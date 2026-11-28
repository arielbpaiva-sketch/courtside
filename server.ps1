# FantasyCast+ : servidor local (sem instalar nada). Serve a pagina e faz proxy para a API da ESPN.
# Os cookies (espn_s2 / SWID) ficam so no config.json deste PC e nunca vao para o navegador.
param([int]$Port = 8787, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root    = $PSScriptRoot
$cfgPath = Join-Path $root 'config.json'

function Get-Cfg {
  $d = [ordered]@{ leagueId = ''; season = 2027; teamId = ''; espn_s2 = ''; swid = '' }
  if (Test-Path $cfgPath) {
    $j = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($k in @($d.Keys)) { if ($null -ne $j.$k) { $d[$k] = $j.$k } }
  }
  return $d
}

function Send-Bytes($ctx, [byte[]]$bytes, [string]$type, [int]$status = 200) {
  $ctx.Response.StatusCode  = $status
  $ctx.Response.ContentType = $type
  $ctx.Response.Headers.Add('Cache-Control', 'no-store')
  $ctx.Response.Headers.Add('Access-Control-Allow-Origin', 'https://fantasy.espn.com')
  $ctx.Response.Headers.Add('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
  $ctx.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
  $ctx.Response.Headers.Add('Access-Control-Allow-Private-Network', 'true')
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  $ctx.Response.OutputStream.Close()
}
function Send-Json($ctx, $obj, [int]$status = 200) {
  $json = $obj | ConvertTo-Json -Depth 6 -Compress
  Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($json)) 'application/json; charset=utf-8' $status
}

function Invoke-Espn($ctx, [string]$url, [bool]$withCookies) {
  $headers = @{ 'User-Agent' = 'Mozilla/5.0'; 'Accept' = 'application/json' }
  if ($withCookies) {
    $c = Get-Cfg
    if ($c.espn_s2 -and $c.swid) { $headers['Cookie'] = "espn_s2=$($c.espn_s2); SWID=$($c.swid)" }
  }
  try {
    $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 20
    Send-Bytes $ctx ($r.RawContentStream.ToArray()) 'application/json; charset=utf-8'
  } catch {
    $code = 502
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    Send-Json $ctx @{ error = $_.Exception.Message; status = $code } $code
  }
}

# Dados empurrados pelo script que roda na aba logada da ESPN (modo sem cookies)
$store = @{}      # sp -> @{ t = DateTime; body = string }
$want  = @{}      # dias que o visualizer pediu
$latest = $null   # sp do dia atual
$forceExtra = $false  # a página pediu pra extensão buscar médias/livres agora

# Logos personalizados dos times (a ESPN so entrega para quem esta logado; a extensao traz e guardamos aqui)
$logoDir = Join-Path $root 'logos'
if (-not (Test-Path $logoDir)) { New-Item -ItemType Directory $logoDir | Out-Null }
# histórico gravado no PC (timeline da noite e chance de vencer ao longo da semana)
$histDir = Join-Path $root 'historico'
if (-not (Test-Path $histDir)) { New-Item -ItemType Directory $histDir | Out-Null }
function Get-ImgType([byte[]]$b) {
  if ($b.Length -ge 4 -and $b[0] -eq 0x89 -and $b[1] -eq 0x50) { return 'image/png' }
  if ($b.Length -ge 3 -and $b[0] -eq 0xFF -and $b[1] -eq 0xD8) { return 'image/jpeg' }
  if ($b.Length -ge 3 -and $b[0] -eq 0x47 -and $b[1] -eq 0x49) { return 'image/gif' }
  if ($b.Length -ge 12 -and $b[8] -eq 0x57 -and $b[9] -eq 0x45) { return 'image/webp' }
  return 'image/svg+xml'
}

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
  # ja tem um servidor rodando (ex.: clicou no atalho de novo): so abre a pagina
  Write-Host "O FantasyCast+ ja esta rodando. Abrindo no navegador..."
  if (-not $NoBrowser) { Start-Process "http://localhost:$Port" }
  Start-Sleep -Seconds 2
  exit
}
Write-Host "FantasyCast+ rodando em http://localhost:$Port  (Ctrl+C para parar)"
if (-not $NoBrowser) {
  # Abre no Chrome uma aba da liga na ESPN (com ela aberta a extensao atualiza a cada 15 s) e depois o FantasyCast+
  $urls = @()
  $c0 = Get-Cfg
  if ("$($c0.leagueId)" -match '^\d+$') { $urls += "https://fantasy.espn.com/basketball/fantasycast?leagueId=$($c0.leagueId)" }
  $urls += "http://localhost:$Port"
  $chrome = $null
  foreach ($k in @('HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe', 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe')) {
    try { $v = (Get-ItemProperty -Path $k -ErrorAction Stop).'(default)'; if ($v -and (Test-Path $v)) { $chrome = $v; break } } catch {}
  }
  if ($chrome) { Start-Process -FilePath $chrome -ArgumentList $urls }
  else { foreach ($u in $urls) { Start-Process $u } }
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $req  = $ctx.Request
    $path = $req.Url.AbsolutePath
    $qs   = $req.QueryString

    if ($req.HttpMethod -eq 'OPTIONS') {
      Send-Bytes $ctx ([byte[]]@()) 'text/plain' 204
    }
    elseif ($path -eq '/api/push' -and $req.HttpMethod -eq 'POST') {
      $sp = $qs['sp']
      # numero = dia da liga; 'avg' = medias da temporada; 'fa' = jogadores livres
      if ($sp -notmatch '^(\d{1,3}|avg|fa|tx|st)$') { Send-Json $ctx @{ error = 'sp invalido' } 400; continue }
      $raw = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
      $store[$sp] = @{ t = Get-Date; body = $raw }
      if ($qs['cur']) { $latest = $sp }
      # só os dias pedidos nos últimos 5 minutos (senão a extensão ficava buscando dias velhos pra sempre)
      $w = @($want.Keys | Where-Object { $_ -ne $latest -and ((Get-Date) - $want[$_]).TotalMinutes -lt 5 })
      $fx = $false
      if ($qs['cur'] -and $forceExtra) { $fx = $true; $forceExtra = $false }
      Send-Json $ctx @{ ok = $true; want = $w; forceExtra = $fx }
    }
    elseif ($path -eq '/api/snap' -and $req.HttpMethod -eq 'POST') {
      # retrato das categorias (vem da extensão) -> uma linha por atualização no arquivo do dia
      $sp = "$($qs['sp'])"
      if ($sp -notmatch '^\d{1,3}$') { Send-Json $ctx @{ error = 'sp invalido' } 400; continue }
      $raw = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
      if ($raw.Length -gt 200000 -or $raw -notmatch '^\{') { Send-Json $ctx @{ error = 'invalido' } 400; continue }
      $ms = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
      $line = '{"t":' + $ms + ',' + $raw.Substring(1).Replace("`r", '').Replace("`n", '') + "`n"
      [IO.File]::AppendAllText((Join-Path $histDir "sp-$sp.jsonl"), $line, (New-Object Text.UTF8Encoding($false)))
      Send-Json $ctx @{ ok = $true }
    }
    elseif ($path -eq '/api/snaps') {
      # devolve a noite gravada como uma lista JSON
      $sp = "$($qs['sp'])"
      if ($sp -notmatch '^\d{1,3}$') { Send-Json $ctx @{ error = 'sp invalido' } 400; continue }
      $f = Join-Path $histDir "sp-$sp.jsonl"
      $body = '[]'
      if (Test-Path $f) { $ls = @([IO.File]::ReadAllLines($f) | Where-Object { $_ -match '^\{' }); $body = '[' + ($ls -join ',') + ']' }
      Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($body)) 'application/json; charset=utf-8'
    }
    elseif ($path -eq '/api/wph') {
      # chance de vencer ao longo da semana (calculada pela página) guardada no PC
      $mp = "$($qs['mp'])"
      if ($mp -notmatch '^\d{1,3}$') { Send-Json $ctx @{ error = 'mp invalido' } 400; continue }
      $f = Join-Path $histDir "wph-$mp.json"
      if ($req.HttpMethod -eq 'POST') {
        $raw = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
        if ($raw -match '^\[' -and $raw.Length -lt 200000) { [IO.File]::WriteAllText($f, $raw, (New-Object Text.UTF8Encoding($false))) }
        Send-Json $ctx @{ ok = $true }
      } else {
        $body = '[]'; if (Test-Path $f) { $body = [IO.File]::ReadAllText($f) }
        Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($body)) 'application/json; charset=utf-8'
      }
    }
    elseif ($path -eq '/api/logo') {
      $id = "$($qs['id'])"
      if ($id -notmatch '^[0-9a-f-]{36}$') { Send-Json $ctx @{ error = 'id invalido' } 400; continue }
      $file = Join-Path $logoDir $id
      if ($req.HttpMethod -eq 'POST') {
        $ms = New-Object IO.MemoryStream; $req.InputStream.CopyTo($ms)
        [IO.File]::WriteAllBytes($file, $ms.ToArray())
        Send-Json $ctx @{ ok = $true }
      } elseif (Test-Path $file) {
        $b = [IO.File]::ReadAllBytes($file)
        Send-Bytes $ctx $b (Get-ImgType $b)
      } else { Send-Json $ctx @{ error = 'logo ainda nao chegou' } 404 }
    }
    elseif ($path -eq '/api/logos') {
      Send-Json $ctx @{ ids = @(Get-ChildItem $logoDir -File | ForEach-Object { $_.Name }) }
    }
    elseif ($path -eq '/api/force-extra' -and $req.HttpMethod -eq 'POST') {
      $forceExtra = $true
      Send-Json $ctx @{ ok = $true }
    }
    elseif ($path -eq '/api/extra') {
      $k = "$($qs['k'])"
      if ($k -notin @('avg', 'fa', 'tx', 'st')) { Send-Json $ctx @{ error = 'k invalido' } 400; continue }
      if ($store[$k]) { Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($store[$k].body)) 'application/json; charset=utf-8' }
      else { Send-Json $ctx @{ error = 'ainda nao chegou'; status = 404 } 404 }
    }
    elseif ($path -eq '/api/push-status') {
      $age = $null; if ($latest -and $store[$latest]) { $age = [int]((Get-Date) - $store[$latest].t).TotalSeconds }
      $xage = $null; if ($store['avg']) { $xage = [int]((Get-Date) - $store['avg'].t).TotalSeconds }
      Send-Json $ctx @{ connected = ($null -ne $age -and $age -lt 90); ageSeconds = $age; extraAge = $xage }
    }
    elseif ($path -eq '/api/config' -and $req.HttpMethod -eq 'GET') {
      $c = Get-Cfg
      Send-Json $ctx @{
        leagueId = "$($c.leagueId)"; season = $c.season; teamId = "$($c.teamId)"
        hasCookies = [bool]($c.espn_s2 -and $c.swid)
        swid = "$($c.swid)"   # SWID identifica o seu time; o espn_s2 nunca sai daqui
      }
    }
    elseif ($path -eq '/api/config' -and $req.HttpMethod -eq 'POST') {
      $body = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json
      $c = Get-Cfg
      foreach ($k in @('leagueId', 'season', 'teamId', 'espn_s2', 'swid')) {
        if ($null -ne $body.$k -and "$($body.$k)" -ne '') { $c[$k] = $body.$k }
      }
      if ($body.clearCookies) { $c['espn_s2'] = ''; $c['swid'] = '' }
      [IO.File]::WriteAllText($cfgPath, ($c | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
      Send-Json $ctx @{ ok = $true }
    }
    elseif ($path -eq '/api/league') {
      $c = Get-Cfg
      # 1) dados empurrados pela aba da ESPN (recentes)
      $want_sp = $qs['sp']
      $key = if ($want_sp -and $want_sp -match '^\d{1,3}$') { $want_sp } else { $latest }
      if ($want_sp -and $want_sp -match '^\d{1,3}$') { $want[$want_sp] = Get-Date }
      if ($key -and $store[$key] -and (((Get-Date) - $store[$key].t).TotalSeconds -lt 120)) {
        Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($store[$key].body)) 'application/json; charset=utf-8'
        continue
      }
      if ($want_sp -and $store.Count -gt 0) { Send-Json $ctx @{ error = 'Aguardando o script da aba da ESPN trazer esse dia'; status = 202 } 202; continue }
      # 2) senao tenta direto na ESPN com cookies
      if (-not $c.leagueId) { Send-Json $ctx @{ error = 'Liga nao configurada'; status = 400 } 400; continue }
      if ("$($c.leagueId)" -notmatch '^\d+$' -or "$($c.season)" -notmatch '^\d{4}$') { Send-Json $ctx @{ error = 'leagueId/season invalidos'; status = 400 } 400; continue }
      $url = "https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/$($c.season)/segments/0/leagues/$($c.leagueId)" +
             '?view=mTeam&view=mSettings&view=mMatchup&view=mMatchupScore&view=mBoxscore&view=mRoster'
      $sp = $qs['sp']
      if ($sp -and $sp -match '^\d{1,3}$') { $url += "&scoringPeriodId=$sp" }
      Invoke-Espn $ctx $url $true
    }
    elseif ($path -eq '/api/scoreboard') {
      $url = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard'
      Invoke-Espn $ctx $url $false
    }
    elseif ($path -eq '/' -or $path -eq '/index.html') {
      Send-Bytes $ctx ([IO.File]::ReadAllBytes((Join-Path $root 'index.html'))) 'text/html; charset=utf-8'
    }
    elseif ($path -eq '/mockups' -or $path -eq '/mockups.html') {
      Send-Bytes $ctx ([IO.File]::ReadAllBytes((Join-Path $root 'mockups.html'))) 'text/html; charset=utf-8'
    }
    elseif ($path -eq '/fontes' -or $path -eq '/fontes.html') {
      Send-Bytes $ctx ([IO.File]::ReadAllBytes((Join-Path $root 'fontes.html'))) 'text/html; charset=utf-8'
    }
    elseif ($path -match '^/(estilos|figurinhas)(\.html)?$') {
      # páginas de mockup
      $f = Join-Path $root ($Matches[1] + '.html')
      if (Test-Path $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) 'text/html; charset=utf-8' } else { Send-Json $ctx @{ error = 'nao encontrado' } 404 }
    }
    else {
      Send-Json $ctx @{ error = 'nao encontrado' } 404
    }
  } catch {
    try { Send-Json $ctx @{ error = $_.Exception.Message } 500 } catch {}
  }
}
