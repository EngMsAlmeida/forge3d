$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path release -Force | Out-Null
$zip = Join-Path $PWD 'release/Forge3D-0.4-Windows-x64.zip'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($zip, [IO.Compression.ZipArchiveMode]::Create)
try {
    $files = @(Get-ChildItem -File -Path FORGE3D.exe, Microsoft.Web.WebView2.Core.dll, Microsoft.Web.WebView2.WinForms.dll, WebView2Loader.dll, *.md)
    $files += @(Get-ChildItem -File -Recurse app,docs,examples | Where-Object Extension -NotIn '.task','.tmp')
    $files += @(Get-ChildItem src/game-state.mjs, tests/containment-0.3.txt, tests/containment-0.4.txt, tests/life.png, tests/kidney.png, tests/contraction.png, tests/layers.png, tests/bone.png, tests/muscle.png, tests/fat.png, tests/wear.png, tests/body.png, tests/paint.png, tests/rig.png, tests/cloth.png, tests/depth.png, tests/fit.png, tests/organs.png, tests/results.txt, tests/ram.csv, tests/vram.csv)
    foreach ($file in $files) {
        $name = [IO.Path]::GetRelativePath($PWD.Path, $file.FullName).Replace('\','/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$file.FullName,$name) | Out-Null
    }
} finally { $archive.Dispose() }
$check = [IO.Compression.ZipFile]::OpenRead($zip)
try {
    if ($check.GetEntry('app/pose.task')) { throw 'Pesos externos encontrados no pacote.' }
    foreach ($file in $files) {
        $name = [IO.Path]::GetRelativePath($PWD.Path,$file.FullName).Replace('\','/')
        $stream = $check.GetEntry($name).Open()
        try {
            if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash $file.FullName).Hash) { throw "Conteúdo divergente em $name" }
        } finally { $stream.Dispose() }
    }
    Write-Output "$($check.Entries.Count) arquivos conferidos"
} finally { $check.Dispose() }
Get-FileHash $zip
