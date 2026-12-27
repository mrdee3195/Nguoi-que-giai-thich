$ErrorActionPreference='Stop'
$exe=Join-Path $PSScriptRoot 'node_modules\electron\dist\electron.exe'
if (-not (Test-Path -LiteralPath $exe)){throw 'Run npm ci and node node_modules/electron/install.js in this directory first.'}
$desktop=[Environment]::GetFolderPath('DesktopDirectory')
$path=Join-Path $desktop 'MrDee Studio V14.lnk'
$shell=New-Object -ComObject WScript.Shell
$link=$shell.CreateShortcut($path)
if((Test-Path -LiteralPath $path) -and $link.TargetPath -ne $exe){throw 'Another shortcut already has this name.'}
$link.TargetPath=$exe
$link.Arguments='"'+$PSScriptRoot+'"'
$link.WorkingDirectory=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\..')).Path
$link.IconLocation=(Join-Path $PSScriptRoot 'studio.ico')+',0'
$link.Description='MrDee Studio V14'
$link.Save()
$check=$shell.CreateShortcut($path)
if($check.TargetPath -ne $exe -or $check.Arguments -ne $link.Arguments){throw 'Could not verify shortcut'}
Write-Output $path
