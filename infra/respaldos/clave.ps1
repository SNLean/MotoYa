# La tarea y el operador deben usar el mismo perfil de Windows.
[CmdletBinding()]
param([switch]$Crear, [switch]$LeerParaNode, [ValidatePattern('^[a-z0-9]{20}$')][string]$ProyectoStorage)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dir = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'MotoYa'
$nombre = if ($ProyectoStorage) { "storage-secret-$ProyectoStorage.dpapi" } else { 'respaldo.dpapi' }
$ruta = Join-Path $dir $nombre
$ambito = [Security.Cryptography.DataProtectionScope]::CurrentUser
$contexto = $null
if ($ProyectoStorage) { $contexto = [Text.Encoding]::ASCII.GetBytes($ProyectoStorage) }
if ($Crear -and $LeerParaNode) { throw 'Operaciones incompatibles.' }
if ($LeerParaNode -and ![Console]::IsOutputRedirected) { throw 'Se requiere el canal privado de Node.' }

try {
  if ($Crear) {
    if (!$ProyectoStorage -and (Get-ChildItem -LiteralPath 'E:\MotoYa\Backups' -Force)) { throw 'Hay copias previas. No se genera otra clave.' }
    if (!(Test-Path -LiteralPath $dir)) {
      $acl = New-Object Security.AccessControl.DirectorySecurity
      $acl.SetAccessRuleProtection($true, $false)
      $usuario = [Security.Principal.WindowsIdentity]::GetCurrent().User
      $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
        $usuario, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
      [IO.Directory]::CreateDirectory($dir, $acl) | Out-Null
    }
    if (!(Get-Acl -LiteralPath $dir).AreAccessRulesProtected) { throw 'Revisar permisos de la carpeta.' }
    if ($ProyectoStorage) {
      $datos = npx.cmd --yes supabase projects api-keys "--remote=$ProyectoStorage" --reveal --output-format json | ConvertFrom-Json
      if ($LASTEXITCODE -ne 0 -or $datos.target.project_ref -cne $ProyectoStorage) { throw 'Proyecto no verificado.' }
      $token = ($datos.keys | Where-Object { $_.type -eq 'secret' -and $_.name -eq 'default' }).api_key
      if ($token -isnot [string] -or $token -cnotmatch '^sb_secret_[A-Za-z0-9_-]{20,}$') { throw 'Falta la credencial de Storage.' }
      $original = [Text.Encoding]::ASCII.GetBytes($token)
      $datos = $token = $null
    } else {
      $original = New-Object byte[] 32
      $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
      try { $rng.GetBytes($original) } finally { $rng.Dispose() }
    }
    $blob = [Security.Cryptography.ProtectedData]::Protect($original, $contexto, $ambito)
    $archivo = [IO.File]::Open($ruta, 'CreateNew', 'Write', 'None')
    try {
      $archivo.Write($blob, 0, $blob.Length)
      $archivo.Flush($true)
    } finally { $archivo.Dispose() }
  }
  $clave = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($ruta), $contexto, $ambito)
  if (!$ProyectoStorage -and $clave.Length -ne 32) { throw 'Longitud incorrecta.' }
  if ($Crear -and (Compare-Object $original $clave -SyncWindow 0)) { throw 'Error de verificacion.' }
  if ($LeerParaNode) {
    [Console]::OpenStandardOutput().Write($clave, 0, $clave.Length)
  } else {
    Write-Host 'Clave local DPAPI verificada.'
  }
} finally {
  if ($original) { [Array]::Clear($original, 0, $original.Length) }
  if ($clave) { [Array]::Clear($clave, 0, $clave.Length) }
}
