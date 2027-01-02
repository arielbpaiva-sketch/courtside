# FantasyCast+ : servidor local (sem instalar nada). Serve a pagina e faz proxy para a API da ESPN.
# O cookie espn_s2 fica so no config.json deste PC. O SWID so vai para a propria pagina do app (com a chave desta execucao).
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

function Send-Bytes($ctx, [byte[]]$bytes, [string]$type, [int]$status = 200, [string]$cache = 'no-store', [bool]$cors = $true) {
  $ctx.Response.StatusCode  = $status
  $ctx.Response.ContentType = $type
  $ctx.Response.Headers.Add('Cache-Control', $cache)
  # a pagina do app leva a chave da configuracao, entao nenhum site pode ler ela (nem a aba da ESPN)
  if ($cors) {
    $ctx.Response.Headers.Add('Access-Control-Allow-Origin', 'https://fantasy.espn.com')
    $ctx.Response.Headers.Add('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
    $ctx.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
    $ctx.Response.Headers.Add('Access-Control-Allow-Private-Network', 'true')
  }
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  $ctx.Response.OutputStream.Close()
}
function Send-Json($ctx, $obj, [int]$status = 200) {
  $json = $obj | ConvertTo-Json -Depth 6 -Compress
  Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($json)) 'application/json; charset=utf-8' $status
}

$direct = @{}   # respostas buscadas direto na ESPN (sem a extensão), guardadas 30 s pra não repetir o pedido a cada atualização
function Invoke-Espn($ctx, [string]$url, [bool]$withCookies, [string]$cacheKey = '') {
  if ($cacheKey -and $direct[$cacheKey] -and ((Get-Date) - $direct[$cacheKey].t).TotalSeconds -lt 30) {
    Send-Bytes $ctx $direct[$cacheKey].b 'application/json; charset=utf-8'; return
  }
  $headers = @{ 'User-Agent' = 'Mozilla/5.0'; 'Accept' = 'application/json' }
  if ($withCookies) {
    $c = Get-Cfg
    if ($c.espn_s2 -and $c.swid) { $headers['Cookie'] = "espn_s2=$($c.espn_s2); SWID=$($c.swid)" }
  }
  try {
    # 10 s no máximo: o servidor atende um pedido por vez, e uma ESPN lenta travava a página e a extensão juntas
    $r = Invoke-WebRequest -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 10
    $b = $r.RawContentStream.ToArray()
    if ($cacheKey) { $direct[$cacheKey] = @{ t = Get-Date; b = $b } }
    Send-Bytes $ctx $b 'application/json; charset=utf-8'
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
# histórico gravado no PC (chance de vencer ao longo da semana)
$histDir = Join-Path $root 'historico'
if (-not (Test-Path $histDir)) { New-Item -ItemType Directory $histDir | Out-Null }
function Get-ImgType([byte[]]$b) {
  if ($b.Length -ge 4 -and $b[0] -eq 0x89 -and $b[1] -eq 0x50) { return 'image/png' }
  if ($b.Length -ge 3 -and $b[0] -eq 0xFF -and $b[1] -eq 0xD8) { return 'image/jpeg' }
  if ($b.Length -ge 3 -and $b[0] -eq 0x47 -and $b[1] -eq 0x49) { return 'image/gif' }
  if ($b.Length -ge 12 -and $b[8] -eq 0x57 -and $b[9] -eq 0x45) { return 'image/webp' }
  return 'image/svg+xml'
}

# chave sorteada a cada vez que o servidor liga: vai dentro da pagina do app e volta no pedido que troca a configuracao.
# Sem ela, ninguem troca a liga nem ve o SWID. (Um programa com acesso aos arquivos deste PC ainda pode abrir o config.json.)
$pageKey = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')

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

    # POST só da própria página, da extensão ou da aba da ESPN: um site qualquer aberto no navegador não pode
    # trocar o config.json, gravar arquivos em logos/ nem empurrar dados falsos. Todo navegador manda a origem no POST;
    # pedido sem ela vem de outro programa e fica de fora
    $origin = "$($req.Headers['Origin'])"
    $daPagina = "$($req.Headers['X-FC-Chave'])" -ceq $pageKey
    if ($req.HttpMethod -eq 'POST' -and
        $origin -ne "http://localhost:$Port" -and $origin -ne 'https://fantasy.espn.com' -and -not $origin.StartsWith('chrome-extension://')) {
      Send-Json $ctx @{ error = 'origem nao permitida' } 403; continue
    }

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
      # cada dia guardado tem 1 a 3 MB: dias antigos que ninguém olha há 1 h saem da memória (a extensão traz de novo se pedirem)
      foreach ($k in @($store.Keys)) {
        if ($k -match '^\d+$' -and $k -ne "$latest" -and $k -ne $sp -and ((Get-Date) - $store[$k].t).TotalMinutes -gt 60) { $store.Remove($k) }
      }
      # só os dias pedidos nos últimos 5 minutos (senão a extensão ficava buscando dias velhos pra sempre)
      $w = @($want.Keys | Where-Object { $_ -ne $latest -and ((Get-Date) - $want[$_]).TotalMinutes -lt 5 })
      $fx = $false
      if ($qs['cur'] -and $forceExtra) { $fx = $true; $forceExtra = $false }
      Send-Json $ctx @{ ok = $true; want = $w; forceExtra = $fx }
    }
    elseif ($path -eq '/api/wph') {
      # chance de vencer ao longo da semana (calculada pela página) guardada no PC
      $mp = "$($qs['mp'])"
      if ($mp -notmatch '^\d{1,3}$') { Send-Json $ctx @{ error = 'mp invalido' } 400; continue }
      # um arquivo por temporada e semana; o antigo (sem temporada) é desta temporada e serve de ponto de partida
      $season = "$($qs['season'])"
      $old = Join-Path $histDir "wph-$mp.json"
      $f = if ($season -match '^\d{4}$') { Join-Path $histDir "wph-$season-$mp.json" } else { $old }
      $src = if (Test-Path $f) { $f } elseif (Test-Path $old) { $old } else { $null }
      if ($req.HttpMethod -eq 'POST') {
        $raw = (New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
        if ($raw -match '^\[' -and $raw.Length -lt 200000) {
          # junta com o que já está guardado (pelo horário de cada ponto) em vez de sobrescrever: um navegador com
          # pouco histórico não apaga o que outro guardou
          $pts = @{}
          $inv = [Globalization.CultureInfo]::InvariantCulture
          $lists = @()
          if ($src) { try { $lists += ,(ConvertFrom-Json ([IO.File]::ReadAllText($src))) } catch {} }
          try { $lists += ,(ConvertFrom-Json $raw) } catch {}
          foreach ($l in $lists) { foreach ($x in @($l)) { if ($null -ne $x.t -and $null -ne $x.p) { $pts[[int64]$x.t] = [double]$x.p } } }
          $keys = @($pts.Keys | Sort-Object)
          if ($keys.Count -gt 1500) { $keys = $keys[($keys.Count - 1500)..($keys.Count - 1)] }
          $json = '[' + (($keys | ForEach-Object { '{"t":' + $_.ToString($inv) + ',"p":' + $pts[$_].ToString('0.####', $inv) + '}' }) -join ',') + ']'
          [IO.File]::WriteAllText($f, $json, (New-Object Text.UTF8Encoding($false)))
        }
        Send-Json $ctx @{ ok = $true }
      } else {
        $body = '[]'; if ($src) { $body = [IO.File]::ReadAllText($src) }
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
        # o escudo nao muda (escudo novo vem com outro id): o navegador guarda por 1 dia em vez de baixar a cada atualizacao
        $b = [IO.File]::ReadAllBytes($file)
        Send-Bytes $ctx $b (Get-ImgType $b) 200 'max-age=86400'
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
      $o = @{
        leagueId = "$($c.leagueId)"; season = $c.season; teamId = "$($c.teamId)"
        hasCookies = [bool]($c.espn_s2 -and $c.swid)
      }
      # o SWID identifica o seu time e so vai para a pagina do app; o espn_s2 nunca sai daqui
      if ($daPagina) { $o['swid'] = "$($c.swid)" }
      Send-Json $ctx $o
    }
    elseif ($path -eq '/api/config' -and $req.HttpMethod -eq 'POST') {
      if (-not $daPagina -or $origin -ne "http://localhost:$Port") { Send-Json $ctx @{ error = 'so a pagina do app troca a configuracao' } 403; continue }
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
      # dia que já passou quase não muda: aceita o que está guardado por até 6 h (antes buscava de novo a cada 2 min)
      $maxAge = 120
      if ($key -and $latest -and $key -match '^\d+$' -and "$latest" -match '^\d+$' -and [int]$key -lt [int]$latest) { $maxAge = 6 * 3600 }
      if ($key -and $store[$key] -and (((Get-Date) - $store[$key].t).TotalSeconds -lt $maxAge)) {
        Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($store[$key].body)) 'application/json; charset=utf-8'
        continue
      }
      if ($want_sp -and $store.Count -gt 0) { Send-Json $ctx @{ error = 'Aguardando o script da aba da ESPN trazer esse dia'; status = 202 } 202; continue }
      # a ESPN pausou a extensão (pedidos demais): não busca direto deste mesmo PC, mostra o último dado guardado
      $blocked = $false
      if ($store['st']) { try { $st = ConvertFrom-Json $store['st'].body; $blocked = [bool]$st.blocked -and [double]$st.until -gt [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() } catch {} }
      if ($blocked -and $key -and $store[$key]) {
        Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($store[$key].body)) 'application/json; charset=utf-8'
        continue
      }
      # 2) senao tenta direto na ESPN com cookies
      if (-not $c.leagueId) { Send-Json $ctx @{ error = 'Liga nao configurada'; status = 400 } 400; continue }
      if ("$($c.leagueId)" -notmatch '^\d+$' -or "$($c.season)" -notmatch '^\d{4}$') { Send-Json $ctx @{ error = 'leagueId/season invalidos'; status = 400 } 400; continue }
      $url = "https://lm-api-reads.fantasy.espn.com/apis/v3/games/fba/seasons/$($c.season)/segments/0/leagues/$($c.leagueId)" +
             '?view=mTeam&view=mSettings&view=mMatchup&view=mMatchupScore&view=mBoxscore&view=mRoster'
      $sp = $qs['sp']
      if ($sp -and $sp -match '^\d{1,3}$') { $url += "&scoringPeriodId=$sp" }
      Invoke-Espn $ctx $url $true "league-$sp"
    }
    elseif ($path -eq '/api/scoreboard') {
      $url = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard'
      Invoke-Espn $ctx $url $false 'scoreboard'
    }
    elseif ($path -eq '/' -or $path -eq '/index.html') {
      $html = [IO.File]::ReadAllText((Join-Path $root 'index.html'), [Text.Encoding]::UTF8)
      $i = $html.IndexOf('<head>', [StringComparison]::Ordinal)
      if ($i -ge 0) { $html = $html.Insert($i + 6, "<meta name=`"fc-chave`" content=`"$pageKey`">") }
      Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($html)) 'text/html; charset=utf-8' 200 'no-store' $false
    }
    elseif ($path -eq '/mockups' -or $path -eq '/mockups.html') {
      Send-Bytes $ctx ([IO.File]::ReadAllBytes((Join-Path $root 'mockups.html'))) 'text/html; charset=utf-8'
    }
    elseif ($path -eq '/fontes' -or $path -eq '/fontes.html') {
      Send-Bytes $ctx ([IO.File]::ReadAllBytes((Join-Path $root 'fontes.html'))) 'text/html; charset=utf-8'
    }
    elseif ($path -match '^/novidades/([\w.-]+\.(mp4|jpg))$') {
      # vídeos e capas da janela de Novidades
      $f = Join-Path $root ('novidades\' + $Matches[1]); $tipo = if ($Matches[2] -eq 'mp4') { 'video/mp4' } else { 'image/jpeg' }
      if (Test-Path $f) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($f)) $tipo } else { Send-Json $ctx @{ error = 'nao encontrado' } 404 }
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
