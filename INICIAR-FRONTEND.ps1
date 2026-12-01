[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw 'Instala Node.js con npm y vuelve a ejecutar este archivo.'
}

Push-Location -LiteralPath $projectRoot
try {
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules') -PathType Container)) {
        Write-Host 'Instalando dependencias del frontend...' -ForegroundColor Cyan
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias.' }
    }

    Write-Host 'Frontend SGEU: http://127.0.0.1:5173/' -ForegroundColor Green
    Write-Host 'No usa backend ni base de datos. Presiona Ctrl+C para detenerlo.' -ForegroundColor Yellow
    & npm.cmd run start
}
finally {
    Pop-Location
}
