# Faz o pacote MSIX do FM HUB Sync (Windows). Os três valores de identidade vêm do Partner Center.
param(
  [string]$Nome = 'FMHUB.Sync.Teste',
  [string]$Editor = 'CN=FMHUBTeste',
  [string]$NomeEditor = 'FM HUB (teste)',
  [string]$Saida = 'fmhub-sync.msix'
)
$ErrorActionPreference = 'Stop'
$raiz = Resolve-Path "$PSScriptRoot\..\.."
$Saida = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Saida)
Push-Location "$raiz\sync"
cargo build --release --locked
if ($LASTEXITCODE) { throw 'não compilou' }
$pasta = Join-Path ([IO.Path]::GetTempPath()) "fmhub-msix-$PID"
New-Item -ItemType Directory -Force "$pasta\imagens" | Out-Null
Copy-Item target\release\fmhub-sync.exe, LEIA-ME.txt $pasta
cargo run -q --release --locked -- licencas | Set-Content -Encoding utf8 "$pasta\LICENCAS.txt"
$versao = (Select-String -Path Cargo.toml -Pattern '^version = "([^"]+)"').Matches[0].Groups[1].Value
Pop-Location

Add-Type -AssemblyName System.Drawing
$icone = [Drawing.Image]::FromFile("$raiz\icone-512.png")
foreach ($i in @(@('loja', 50), @('quadrado150', 150), @('quadrado44', 44))) {
  $b = New-Object Drawing.Bitmap($icone, $i[1], $i[1])
  $b.Save("$pasta\imagens\$($i[0]).png", [Drawing.Imaging.ImageFormat]::Png)
  $b.Dispose()
}
$icone.Dispose()

(Get-Content -Raw -Encoding utf8 "$PSScriptRoot\AppxManifest.xml").Replace('{NOME}', $Nome).Replace('{EDITOR}', $Editor).
  Replace('{NOMEEDITOR}', $NomeEditor).Replace('{VERSAO}', $versao) | Set-Content -Encoding utf8 "$pasta\AppxManifest.xml"

$sdk = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\makeappx.exe" | Sort-Object FullName | Select-Object -Last 1
& $sdk.FullName pack /o /d $pasta /p $Saida
if ($LASTEXITCODE) { throw 'makeappx falhou' }
Remove-Item -Recurse -Force $pasta
