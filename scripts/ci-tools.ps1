# For a clean, ephemeral Windows runner only. No machine-wide changes.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_OS -ne 'Windows') {
    throw 'Only run during Windows PR verification'
}
$base = Join-Path $env:RUNNER_TEMP 'pastel-diary-tools'
New-Item -ItemType Directory -Path $base | Out-Null

function Install-PortableArchive($url, $file, $expected, $name) {
    $zip = Join-Path $base $file
    $target = Join-Path $base $name
    curl.exe --fail --silent --show-error --location --proto '=https' --retry 2 -o $zip $url
    if ($LASTEXITCODE -ne 0 -or (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) {
        throw "Could not verify $name"
    }
    [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $target)
}

Install-PortableArchive 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' 'node.zip' '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' runtime
Install-PortableArchive 'https://github.com/axllent/mailpit/releases/download/v1.35.1/mailpit-windows-amd64.zip' 'mailpit.zip' '9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27' mailpit
Install-PortableArchive 'https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_windows_x64.zip' 'gitleaks.zip' 'd29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e' gitleaks
Install-PortableArchive 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-9.0.9.zip' 'mongo.zip' 'ca8fc7941378a7a18aeffcdf02761b13da0d5affc87972354e42fcdb4463efb8' mongo

$mongod = @(Get-ChildItem -LiteralPath (Join-Path $base 'mongo') -Filter mongod.exe -File -Recurse)
if ($mongod.Count -ne 1) { throw 'Expected one mongod binary' }
"MONGOD_BIN=$($mongod[0].FullName)" >> $env:GITHUB_ENV
foreach ($path in @('runtime\node-v24.24.0-win-x64','gitleaks','mailpit')) {
    Join-Path $base $path >> $env:GITHUB_PATH
}
