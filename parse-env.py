
import re

try:
    with open('.env', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Try to find common patterns
    patterns = {
        'DATABASE_URL': r'DATABASE_URL="(.*?)"',
        'GITHUB_TOKEN': r'GITHUB_TOKEN="(.*?)"',
        'GITHUB_ORG': r'GITHUB_ORG="(.*?)"',
        'NEXTAUTH_SECRET': r'NEXTAUTH_SECRET=(.*)',
        'NEXTAUTH_URL': r'NEXTAUTH_URL=(.*)',
        'EMAIL_PASS': r'EMAIL_PASS="(.*?)"'
    }
    
    results = {}
    for key, pattern in patterns.items():
        match = re.search(pattern, content)
        if match:
            results[key] = match.group(1).strip()
    
    print("--- Extracted ---")
    for k, v in results.items():
        print(f"{k}: {v[:5]}...")

    # If GitHub token is not found with quotes, try without
    if 'GITHUB_TOKEN' not in results:
        match = re.search(r'GITHUB_TOKEN=(ghp_[\w]+)', content)
        if match:
            results['GITHUB_TOKEN'] = match.group(1).strip()
            print(f"GITHUB_TOKEN (no quotes): {results['GITHUB_TOKEN'][:5]}...")

except Exception as e:
    print(f"Error: {e}")
