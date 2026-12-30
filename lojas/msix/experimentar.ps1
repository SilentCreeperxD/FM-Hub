# Só para testar (pede PowerShell como administrador): assina com um certificado descartável, instala, abre e confirma
# que o programa instalado responde. No fim desinstala. O pacote que vai para a loja não é assinado assim.
param([string]$Pacote = 'fmhub-sync.msix', [string]$Editor = 'CN=FMHUBTeste', [string]$Nome = 'FMHUB.Sync.Teste')
$ErrorActionPreference = 'Stop'
$copia = Join-Path ([IO.Path]::GetTempPath()) 'fmhub-teste.msix'
Copy-Item $Pacote $copia -Force
$cert = New-SelfSignedCertificate -Type Custom -Subject $Editor -KeyUsage DigitalSignature -CertStoreLocation Cert:\CurrentUser\My `
  -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
$cer = "$copia.cer"
Export-Certificate -Cert $cert -FilePath $cer | Out-Null
Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
try {
  $sign = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\signtool.exe" | Sort-Object FullName | Select-Object -Last 1
  & $sign.FullName sign /fd SHA256 /sha1 $cert.Thumbprint $copia
  if ($LASTEXITCODE) { throw 'signtool falhou' }
  Add-AppxPackage $copia
  $app = Get-AppxPackage $Nome
  Start-Process "shell:AppsFolder\$($app.PackageFamilyName)!Sync"
  $ok = $false
  foreach ($i in 1..30) {
    Start-Sleep 1
    $porta = Get-NetTCPConnection -LocalPort 47124 -State Listen -ErrorAction SilentlyContinue
    if ($porta) { $ok = $true; break }
  }
  if (-not $ok) { throw 'o programa instalado não abriu a porta 47124' }
  $p = Get-Process -Id $porta[0].OwningProcess
  if ($p.Path -notlike '*WindowsApps*') { throw "respondeu outro programa: $($p.Path)" }
  Start-Sleep 5
  if ($p.HasExited) { throw 'o programa instalado fechou-se' }
  Write-Host "Instalado e a funcionar: $($p.Path)"
  Stop-Process -Id $p.Id
} finally {
  Get-AppxPackage $Nome | Remove-AppxPackage -ErrorAction SilentlyContinue
  Remove-Item "Cert:\LocalMachine\TrustedPeople\$($cert.Thumbprint)", "Cert:\CurrentUser\My\$($cert.Thumbprint)"
  Remove-Item $copia, $cer
}
