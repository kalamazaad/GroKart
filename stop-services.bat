@echo off
title Stop GroKart Microservices
color 0C
echo ==============================================================================
echo                   STOPPING GROKART MICROSERVICES
echo ==============================================================================
echo.
echo Terminating all running Java microservice processes...
taskkill /F /IM java.exe /T 2>nul
echo.
echo All microservice processes have been stopped.
echo ==============================================================================
pause
