@echo off
setlocal EnableExtensions DisableDelayedExpansion

set "TASK_NAME=BioBank_NodeJS_Server"
set "HTTP_PORT=8000"
set "BAT_FILE=%~f0"
set "APP_DIR=%~dp0"
set "SERVER_FILE=%~dp0server.js"
set "LOG_DIR=%ProgramData%\BioBank"
set "LOG_FILE=%LOG_DIR%\server-startup.log"

if /i "%~1"=="--background" goto START_BACKGROUND

title Bio-Bank Server Manager
echo.
echo Bio-Bank automatic startup setup
echo.

powershell.exe -NoProfile -Command "if (-not ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { exit 1 }"
if errorlevel 1 (
    echo Requesting administrator permission...
    powershell.exe -NoProfile -Command "try { Start-Process -FilePath $env:ComSpec -ArgumentList ('/d /c ' + [char]34 + [char]34 + $env:BAT_FILE + [char]34 + [char]34) -Verb RunAs -ErrorAction Stop } catch { Write-Error $_; exit 1 }"
    if errorlevel 1 (
        echo ERROR: Administrator permission is required to configure startup.
        pause
        exit /b 1
    )
    exit /b 0
)

set "NODE_EXE="
for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%N"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"

if not defined NODE_EXE (
    echo ERROR: Node.js was not found. Install Node.js and run this file again.
    pause
    exit /b 1
)
if not exist "%SERVER_FILE%" (
    echo ERROR: server.js was not found in "%APP_DIR%".
    pause
    exit /b 1
)

echo Registering a task to start the server when Windows starts...
powershell.exe -NoProfile -Command "$ErrorActionPreference = 'Stop'; try { $arguments = '/d /c ' + [char]34 + [char]34 + $env:BAT_FILE + [char]34 + ' --background ' + [char]34 + $env:NODE_EXE + [char]34 + [char]34; $action = New-ScheduledTaskAction -Execute $env:ComSpec -Argument $arguments; $trigger = New-ScheduledTaskTrigger -AtStartup; $principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest; $settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Seconds 0) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable; Register-ScheduledTask -TaskName $env:TASK_NAME -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Starts the Bio-Bank server at Windows startup.' -Force | Out-Null; Start-ScheduledTask -TaskName $env:TASK_NAME } catch { Write-Error $_; exit 1 }"
if errorlevel 1 (
    echo ERROR: Could not register or start the scheduled task.
    pause
    exit /b 1
)

echo.
echo Startup task registered and server start requested.
echo Windows will start it again after a restart, before anyone logs in.
echo Local URL: http://localhost:%HTTP_PORT%/login.html
echo Network URLs for devices on the same network:
""%NODE_EXE%" -e "const interfaces = require('os').networkInterfaces(); let count = 0; for (const [name, addresses] of Object.entries(interfaces)) { for (const address of addresses) { if (address.family === 'IPv4' && !address.internal) { console.log('  ' + name + ': http://' + address.address + ':%HTTP_PORT%/login.html'); count++; } } } if (count === 0) console.log('  No network IPv4 address found. Check the network connection.');"
if errorlevel 1 echo ERROR: Could not determine the network URLs.
echo.
echo To stop or start the server, run these commands in PowerShell as Administrator:
echo   Stop:  Stop-ScheduledTask -TaskName "%TASK_NAME%"
echo   Start: Start-ScheduledTask -TaskName "%TASK_NAME%"
echo To restart, run the stop command followed by the start command.
echo Stopping the task does not disable automatic startup at the next boot.
echo.
echo If it does not start, check "%LOG_FILE%" and Task Scheduler.
echo Another program using port %HTTP_PORT% can prevent the server from starting.
echo.
pause
exit /b 0

:START_BACKGROUND
set "NODE_EXE=%~2"
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%" 2>nul
if not exist "%LOG_DIR%" exit /b 1
if not exist "%NODE_EXE%" (
    echo [%date% %time%] ERROR: Node.js executable not found: "%NODE_EXE%" >> "%LOG_FILE%"
    exit /b 1
)
if not exist "%SERVER_FILE%" (
    echo [%date% %time%] ERROR: server.js not found: "%SERVER_FILE%" >> "%LOG_FILE%"
    exit /b 1
)
cd /d "%APP_DIR%"
if errorlevel 1 (
    echo [%date% %time%] ERROR: Cannot access application directory: "%APP_DIR%" >> "%LOG_FILE%"
    exit /b 1
)

:RESTART_SERVER
echo [%date% %time%] Starting Bio-Bank server... >> "%LOG_FILE%"
"%NODE_EXE%" "%SERVER_FILE%" >> "%LOG_FILE%" 2>&1
echo [%date% %time%] Server stopped. Restarting in 5 seconds... >> "%LOG_FILE%"
ping -n 6 127.0.0.1 >nul
goto RESTART_SERVER
