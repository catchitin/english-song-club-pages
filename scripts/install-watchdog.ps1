$ErrorActionPreference = 'Stop'
# A disabled notification service must not prevent the hourly log or recovery.
try {
    & (Join-Path $PSScriptRoot 'install-notification.ps1')
} catch {
    $runtime = 'G:\My Coding\english-song-club-local\pages-watchdog'
    New-Item -ItemType Directory -Path $runtime -Force | Out-Null
    Add-Content -LiteralPath "$runtime/errors.log" -Value "$([DateTimeOffset]::UtcNow.ToString('o')) notification setup unavailable; using local failure log"
}
$scriptPath = Join-Path $PSScriptRoot 'watch-mirror-hidden.vbs'
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\wscript.exe" -Argument "//B //NoLogo `"$scriptPath`""
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(10) -RepetitionInterval (New-TimeSpan -Hours 1)
$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'EnglishSongClub-PagesWatchdog' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Hourly silent mirror health check; automatic recovery and failure-only alerts.' -Force | Select-Object TaskName, State
