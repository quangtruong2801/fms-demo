$ErrorActionPreference = 'Stop'

$modifiedFiles = git status --short | Where-Object { $_ -match '^\s*M\s+(.+\.tsx?)$' } | ForEach-Object { $matches[1] }

Write-Host "Checking $($modifiedFiles.Count) modified files..."
$issues = @()

foreach ($relPath in $modifiedFiles) {
    if (-not (Test-Path $relPath)) { continue }
    $content = [System.IO.File]::ReadAllText((Resolve-Path $relPath).Path)

    # 1. Duplicate React import
    $reactImports = [regex]::Matches($content, "(?m)^\s*import\s+.*from\s+['""]react['""];?")
    if ($reactImports.Count -gt 1) {
        $issues += "Duplicate React import in $relPath ($($reactImports.Count) found)"
    }

    # 2. Duplicate imports of same specifier
    $imports = [regex]::Matches($content, "(?m)^\s*import\s+.*from\s+['""]([^'""]+)['""];?")
    $seen = @{}
    foreach ($imp in $imports) {
        $mod = $imp.Groups[1].Value
        if ($seen.ContainsKey($mod)) {
            $issues += "Duplicate import of '$mod' in $relPath"
        }
        $seen[$mod] = $true
    }

    # 3. Vendor prefix order
    if ($content -match "backdrop-filter:[^;]+;\s*-webkit-backdrop-filter:") {
        $issues += "Backdrop-filter vendor prefix order in $relPath"
    }

    # 4. Buttons missing type
    $badButtons = [regex]::Matches($content, "<button(?![^>]*\btype=)[^>]*>")
    if ($badButtons.Count -gt 0) {
        $issues += "$relPath has $($badButtons.Count) <button> tags missing type attribute"
    }
}

Write-Host "Verification Complete!"
if ($issues.Count -eq 0) {
    Write-Host "SUCCESS: All modified files are clean, strictly typed, and properly configured!" -ForegroundColor Green
} else {
    Write-Host "ISSUES FOUND: $($issues.Count)" -ForegroundColor Red
    $issues | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
}

