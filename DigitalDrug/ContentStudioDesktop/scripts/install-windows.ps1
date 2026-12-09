param([string]$SourceDirectory)
$ErrorActionPreference = 'Stop'
if (-not $SourceDirectory) {
    $SourceDirectory = if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'ZenWave Studio.exe')) { $PSScriptRoot } else { Join-Path $PSScriptRoot '../release/win-unpacked' }
}
$sourcePath = (Resolve-Path -LiteralPath $SourceDirectory).Path.TrimEnd('\')
$programsPath = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs'))
$targetPath = Join-Path $programsPath 'ZenWave Studio'
if (-not (Test-Path -LiteralPath (Join-Path $sourcePath 'ZenWave Studio.exe')) -or -not (Test-Path -LiteralPath (Join-Path $sourcePath 'resources/app.asar'))) { throw 'Choose the complete unpacked ZenWave Studio folder.' }
if ($sourcePath -eq $targetPath -or $sourcePath.StartsWith($targetPath + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Run this installer from the downloaded or newly built copy, outside the installed folder.' }
if (Test-Path -LiteralPath $targetPath) {
    if ((Get-Item -LiteralPath $targetPath).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'The installation folder cannot be a link.' }
    if (-not (Test-Path -LiteralPath (Join-Path $targetPath 'resources/app.asar'))) { throw 'The installation folder contains an unrecognized application. Choose a different location manually.' }
}
$running = Get-CimInstance Win32_Process -Filter "name = 'ZenWave Studio.exe'" | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($targetPath + '\', [StringComparison]::OrdinalIgnoreCase) }
if ($running) { throw 'Close the installed ZenWave Studio before installing this update.' }
New-Item -ItemType Directory -Path $programsPath -Force | Out-Null
$suffix = [Guid]::NewGuid().ToString('N')
$stagePath = Join-Path $programsPath ('.ZenWave-incoming-' + $suffix)
$backupPath = Join-Path $programsPath ('ZenWave Studio Previous-' + $suffix)
foreach ($checkedPath in @($targetPath, $stagePath, $backupPath)) {
    if ([IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($checkedPath)) -ne $programsPath) { throw 'Installation path is outside the intended Programs folder.' }
}
New-Item -ItemType Directory -Path $stagePath | Out-Null
Get-ChildItem -LiteralPath $sourcePath -Force | Copy-Item -Destination $stagePath -Recurse -Force
$sourceHash = (Get-FileHash -LiteralPath (Join-Path $sourcePath 'resources/app.asar') -Algorithm SHA256).Hash
if ((Get-FileHash -LiteralPath (Join-Path $stagePath 'resources/app.asar') -Algorithm SHA256).Hash -ne $sourceHash) { throw 'The copied application failed verification. The installed application has not changed.' }
$hadPrevious = Test-Path -LiteralPath $targetPath
if ($hadPrevious) { Move-Item -LiteralPath $targetPath -Destination $backupPath }
try { Move-Item -LiteralPath $stagePath -Destination $targetPath }
catch {
    if ($hadPrevious -and -not (Test-Path -LiteralPath $targetPath)) { Move-Item -LiteralPath $backupPath -Destination $targetPath }
    throw
}
$shortcutPath = Join-Path ([Environment]::GetFolderPath('Desktop')) 'ZenWave Content Studio.lnk'
$shortcutShell = New-Object -ComObject WScript.Shell
$shortcut = $shortcutShell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = Join-Path $targetPath 'ZenWave Studio.exe'
$shortcut.WorkingDirectory = $targetPath
$shortcut.IconLocation = $shortcut.TargetPath + ',0'
$shortcut.WindowStyle = 1
$shortcut.Description = 'ZenWave Content Studio for Windows'
$shortcut.Save()
Write-Output "Installed ZenWave Studio: $targetPath"
Write-Output "Desktop shortcut: $shortcutPath"
if ($hadPrevious) { Write-Output "Previous application retained: $backupPath" }
Write-Output 'Saved sessions and imported stories remain in your existing app profile.'
