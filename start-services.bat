@echo off
title GroKart Microservices Launcher
color 0A
echo ==============================================================================
echo                   GROKART LOGISTICS - MICROSERVICES LAUNCHER
echo ==============================================================================
echo.

set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot
set PATH=%JAVA_HOME%\bin;%PATH%

echo [1/7] Launching Eureka Server (Port 9000)...
start "Eureka Server [Port 9000]" cmd /k "cd /d E:\SoaProject\eurekaserver && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo Waiting 12 seconds for Eureka Server to initialize...
timeout /t 12 /nobreak >nul

echo [2/7] Launching API Gateway (Port 8080)...
start "API Gateway [Port 8080]" cmd /k "cd /d E:\SoaProject\gateway && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo [3/7] Launching User Service (Port 8081)...
start "User Service [Port 8081]" cmd /k "cd /d E:\SoaProject\userservice && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo [4/7] Launching Product Service (Port 8082)...
start "Product Service [Port 8082]" cmd /k "cd /d E:\SoaProject\productservice && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo [5/7] Launching Inventory Service (Port 8084)...
start "Inventory Service [Port 8084]" cmd /k "cd /d E:\SoaProject\inventoryservice && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo [6/7] Launching Order Service (Port 8083)...
start "Order Service [Port 8083]" cmd /k "cd /d E:\SoaProject\orderservice && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo [7/7] Launching Stock Refill Notification Service (Port 8085)...
start "Stock Refill Notification Service [Port 8085]" cmd /k "cd /d E:\SoaProject\stockrefillnotificationservice && set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot&& mvn spring-boot:run"

echo.
echo ==============================================================================
echo All 7 microservices have been launched in separate terminal windows!
echo Once started, open Eureka dashboard at: http://localhost:9000
echo Test your APIs using Gateway at:       http://localhost:8080
echo Database:                              grokart (PostgreSQL)
echo ==============================================================================
echo.
pause
