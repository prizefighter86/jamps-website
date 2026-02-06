
import re
import os

def recover():
    try:
        with open('.env', 'r', encoding='utf-8') as f:
            content = f.read()
        
        # More flexible patterns
        patterns = {
            'DATABASE_URL': r'DATABASE_URL\s*=\s*"(.*?)"',
            'GITHUB_TOKEN': r'GITHUB_TOKEN\s*=\s*("(.*?)"|(ghp_[\w]+))',
            'GITHUB_ORG': r'GITHUB_ORG\s*=\s*("(.*?)"|([\w-]+))',
            'EMAIL_PASS': r'EMAIL_PASS\s*=\s*"(.*?)"',
            'NEXTAUTH_SECRET': r'NEXTAUTH_SECRET\s*=\s*([\w-]+)',
            'NEXTAUTH_URL': r'NEXTAUTH_URL\s*=\s*(http[^\s]+)'
        }
        
        results = {}
        # Special extraction for messy content
        for line in content.split('\n'):
            line = line.strip()
            if not line: continue
            if '=' in line:
                key, val = line.split('=', 1)
                key = key.strip()
                val = val.strip().strip('"')
                if key in patterns:
                    results[key] = val

        # Fallback to regex if line split failed
        for key, pattern in patterns.items():
            if key not in results:
                match = re.search(pattern, content)
                if match:
                    # Grouping handle
                    val = match.group(match.lastindex) if match.lastindex else match.group(1)
                    results[key] = val.strip().strip('"')

        # Ensure defaults if missing
        if 'NEXTAUTH_URL' not in results: results['NEXTAUTH_URL'] = 'http://localhost:3000'
        if 'NEXTAUTH_SECRET' not in results: results['NEXTAUTH_SECRET'] = 'JAMPS_DEFAULT_SECRET_12345'
        if 'GITHUB_ORG' not in results: results['GITHUB_ORG'] = 'JAMPS-Ltd'

        print(f"Recovered {len(results)} keys.")
        
        # Write clean file
        with open('.env.clean', 'w', encoding='utf-8') as f:
            for k, v in results.items():
                if k in ['DATABASE_URL', 'GITHUB_TOKEN', 'GITHUB_ORG', 'EMAIL_PASS']:
                    f.write(f'{k}="{v}"\n')
                else:
                    f.write(f'{k}={v}\n')
        
        print("Written .env.clean")
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

if recover():
    if os.path.exists('.env.clean'):
        os.replace('.env.clean', '.env')
        print("Replaced .env with clean version.")
