# Full Verification Script
$ErrorActionPreference = 'Stop'
$files = Get-ChildItem -Path "src" -Recurse -Include *.ts, *.tsx

Write-Host "Verifying $($files.Count) TypeScript files..."
$issues = @()

foreach ($file in $files) {
    $content = Get-Content -Path $file.FullName -Raw
    $relPath = $file.FullName.Replace("c:\VNTT\FMS\", "")

    # 1. Duplicate React imports
    $reactImports = [regex]::Matches($content, "(?m)^\s*import\s+.*from\s+['""]react['""];?")
    if ($reactImports.Count -gt 1) {
        $issues += "Duplicate React import in $relPath ($($reactImports.Count) found)"
    }

    # 2. Check balanced braces
    $openBraces = ($content.ToCharArray() | Where-Object { $_ -eq '{' }).Count
    $closeBraces = ($content.ToCharArray() | Where-Object { $_ -eq '}' }).Count
    if ($openBraces -ne $closeBraces) {
        $issues += "Mismatched braces in $relPath (Open: $openBraces, Close: $closeBraces)"
    }

    # 3. Check balanced parentheses
    $openParens = ($content.ToCharArray() | Where-Object { $_ -eq '(' }).Count
    $closeParens = ($content.ToCharArray() | Where-Object { $_ -eq ')' }).Count
    if ($openParens -ne $closeParens) {
        $issues += "Mismatched parentheses in $relPath (Open: $openParens, Close: $closeParens)"
    }

    # 4. Check balanced square brackets
    $openBrackets = ($content.ToCharArray() | Where-Object { $_ -eq '[' }).Count
    $closeBrackets = ($content.ToCharArray() | Where-Object { $_ -eq ']' }).Count
    if ($openBrackets -ne $closeBrackets) {
        $issues += "Mismatched brackets in $relPath (Open: $openBrackets, Close: $closeBrackets)"
    }

    # 5. Check vendor prefix order for backdrop-filter
    if ($content -match "backdrop-filter:[^;]+;\s*-webkit-backdrop-filter:") {
        $issues += "Backdrop filter vendor prefix order issue in $relPath (-webkit should precede standard)"
    }
}

Write-Host "--- Verification Results ---"
if ($issues.Count -eq 0) {
    Write-Host "SUCCESS: All $($files.Count) files passed structural checks with 0 issues!" -ForegroundColor Green
} else {
    Write-Host "FAILED: Found $($issues.Count) issues:" -ForegroundColor Red
    $issues | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
    exit 1
}

