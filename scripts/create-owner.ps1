param([string]$ProjectUrl = '')

$ErrorActionPreference = 'Stop'

Write-Host 'Crear acceso privado de Marielys (sin correo personal).'
Write-Host 'Las contrasenas y claves se piden de forma privada y no se guardan en archivos.'

$url = $ProjectUrl
if ([string]::IsNullOrWhiteSpace($url)) {
  $url = Read-Host 'Project URL de Supabase (https://...supabase.co)'
}
$secret = Read-Host 'Clave PRIVADA secret/service_role de Supabase (solo en esta ventana)' -AsSecureString
$password = Read-Host 'Nueva contrasena para marielysc (minimo 10 caracteres)' -AsSecureString
$confirmation = Read-Host 'Repite la contrasena' -AsSecureString

$plainPassword = [System.Net.NetworkCredential]::new('', $password).Password
$plainConfirmation = [System.Net.NetworkCredential]::new('', $confirmation).Password

try {
  if ($plainPassword -cne $plainConfirmation) { throw 'Las contrasenas no coinciden. No se creo ninguna cuenta.' }
  $payload = @{
    url = $url
    username = 'marielysc'
    password = $plainPassword
    secretKey = [System.Net.NetworkCredential]::new('', $secret).Password
  } | ConvertTo-Json -Compress
  $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
  $payload | & node "$PSScriptRoot\create-owner.mjs"
  if ($LASTEXITCODE -ne 0) { throw 'La configuracion no se completo. Revisa el mensaje anterior.' }
}
finally {
  $payload = $null
  $plainPassword = $null
  $plainConfirmation = $null
  $secret.Dispose()
  $password.Dispose()
  $confirmation.Dispose()
}
