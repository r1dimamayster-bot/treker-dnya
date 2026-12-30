# пуш у main — GitHub Pages деплоїть за 1-2 хв (Windows PowerShell бо WSL не має мережі до github)
Set-Location F:\1127\treker-dnya
git push origin main 2>&1 | Out-String
