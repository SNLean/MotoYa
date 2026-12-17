# Ejecutar manualmente como administrador, desde la cuenta que hara las copias.
# Sin -Activar solo muestra la definicion.
[CmdletBinding()]
param([switch]$Activar, [switch]$SoloConSesion)
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe -CommandType Application).Source
$script = Join-Path $PSScriptRoot 'respaldo.mjs'
$accion = New-ScheduledTaskAction -Execute $node -Argument ('"{0}" copiar' -f $script)
$zona = [TimeZoneInfo]::FindSystemTimeZoneById('Argentina Standard Time')
$hoy = [TimeZoneInfo]::ConvertTimeFromUtc([datetime]::UtcNow, $zona).Date
$inicio = [TimeZoneInfo]::ConvertTimeToUtc($hoy.AddHours(3), $zona)
$diario = New-ScheduledTaskTrigger -Daily -At $inicio.ToLocalTime()
$diario.StartBoundary = $inicio.ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
$ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
  -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 30) `
  -ExecutionTimeLimit (New-TimeSpan -Hours 12) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$tarea = New-ScheduledTask -Action $accion -Trigger $diario -Settings $ajustes
$accionBajas = New-ScheduledTaskAction -Execute $node -Argument ('"{0}" bajas' -f $script)
$cadaCinco = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$ajustesBajas = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 4) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$bajas = New-ScheduledTask -Action $accionBajas -Trigger $cadaCinco -Settings $ajustesBajas
if (!$Activar) { $tarea | Format-List; $diario | Format-List; $ajustes | Format-List; $cadaCinco.Repetition | Format-List; return }
if (Get-ScheduledTask -TaskName 'MotoYa-Respaldo','MotoYa-Bajas' -ErrorAction SilentlyContinue) {
  throw 'Revisar las tareas existentes antes de continuar.'
}
& $node $script bajas
if ($LASTEXITCODE -ne 0) { throw 'No se pudo verificar el registro de bajas.' }
$usuario = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$registro = @{}
if ($SoloConSesion) {
  $principal = New-ScheduledTaskPrincipal -UserId $usuario -LogonType Interactive -RunLevel Limited
  $bajas.Principal = $principal
  $tarea.Principal = $principal
} else {
  $cred = Get-Credential -UserName $usuario -Message 'Cuenta de Windows para ejecutar sin sesion iniciada'
  if ($cred.UserName -ne $usuario) { throw 'Usar la misma cuenta que se probo manualmente' }
  $registro = @{ User = $usuario; Password = $cred.GetNetworkCredential().Password }
}
Register-ScheduledTask -TaskName 'MotoYa-Bajas' -InputObject $bajas @registro
try {
  Register-ScheduledTask -TaskName 'MotoYa-Respaldo' -InputObject $tarea @registro
} catch {
  Unregister-ScheduledTask -TaskName 'MotoYa-Bajas' -Confirm:$false
  throw
}
