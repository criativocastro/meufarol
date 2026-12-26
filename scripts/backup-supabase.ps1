[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[a-z0-9]{20}$')]
  [string]$ProjectRef,

  [ValidatePattern('^[a-z0-9-]+\.pooler\.supabase\.com$')]
  [string]$PoolerHost
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw 'Docker CLI was not found. Start Docker Desktop and try again.'
}

& docker info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) {
  throw 'Docker Engine is unavailable. Start Docker Desktop and try again.'
}

$backupDirectory = Join-Path $env:LOCALAPPDATA 'MeuFarol\backups'
New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null

$backupName = 'meufarol-{0}.dump' -f (Get-Date -Format 'yyyyMMdd-HHmmss')
$outputPath = Join-Path $backupDirectory $backupName
if (Test-Path -LiteralPath $outputPath) {
  throw "Backup already exists: $outputPath"
}

$securePassword = Read-Host 'Supabase database password (input is hidden)' -AsSecureString
if ($securePassword.Length -eq 0) {
  $securePassword.Dispose()
  throw 'A database password is required.'
}

$passwordPointer = [IntPtr]::Zero
$dumpSucceeded = $false
$hadPasswordEnvironment = Test-Path Env:PGPASSWORD
$previousPasswordEnvironment = $env:PGPASSWORD
try {
  $passwordPointer = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
  $env:PGPASSWORD = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

  $volume = '{0}:/backup' -f $backupDirectory
  if ($PoolerHost) {
    $databaseUri = 'postgresql://postgres.{0}@{1}:5432/postgres?sslmode=require' -f $ProjectRef, $PoolerHost
  }
  else {
    $databaseUri = 'postgresql://postgres@db.{0}.supabase.co:5432/postgres?sslmode=require' -f $ProjectRef
  }
  $containerPath = '/backup/{0}' -f $backupName
  $dockerArgs = @(
    'run', '--rm',
    '--env', 'PGPASSWORD',
    '--volume', $volume,
    'postgres:18',
    'pg_dump',
    '--format=custom',
    '--no-owner',
    '--no-acl',
    '--dbname', $databaseUri,
    '--file', $containerPath
  )

  & docker @dockerArgs
  if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed with exit code $LASTEXITCODE. Verify the password and database connectivity."
  }
  $dumpSucceeded = $true
}
finally {
  if ($passwordPointer -ne [IntPtr]::Zero) {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  }
  $securePassword.Dispose()
  if ($hadPasswordEnvironment) {
    $env:PGPASSWORD = $previousPasswordEnvironment
  }
  elseif (Test-Path Env:PGPASSWORD) {
    Remove-Item Env:PGPASSWORD -ErrorAction Stop
  }
  if (-not $dumpSucceeded -and (Test-Path -LiteralPath $outputPath)) {
    Remove-Item -LiteralPath $outputPath -Force
  }
}

$backupFile = Get-Item -LiteralPath $outputPath
if ($backupFile.Length -eq 0) {
  throw "Backup is empty: $outputPath"
}

Write-Output ('Backup created: {0} ({1:N0} bytes)' -f $outputPath, $backupFile.Length)
