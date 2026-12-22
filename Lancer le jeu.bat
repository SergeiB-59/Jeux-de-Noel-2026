@echo off
chcp 65001 >nul
title Minuit moins une
cd /d "%~dp0"
if exist "moteur\node.exe" (
  "moteur\node.exe" "serveur\index.js"
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo.
    echo  Il manque des fichiers. Fais un clic droit sur le dossier ZIP, choisis "Extraire tout",
    echo  puis relance "Lancer le jeu" depuis le dossier extrait.
    echo.
  ) else (
    if not exist "node_modules\ws" call npm install --omit=dev
    node "serveur\index.js"
  )
)
echo.
pause
