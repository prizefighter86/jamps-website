
import string

def clean():
    try:
        with open('.env', 'rb') as f:
            data = f.read()
            
        # Remove all null bytes and weird whitespace
        text = data.replace(b'\x00', b'').decode('utf-8', errors='ignore')
        
        # Split by potential line endings
        lines = text.replace('\r', '\n').split('\n')
        
        clean_lines = []
        for line in lines:
            line = line.strip()
            if not line: continue
            
            # If line is extremely long and mostly spaces, it might be a merged line
            if '  ' in line:
                # Try to split by large space gap
                subparts = [p.strip() for p in line.split('  ') if p.strip()]
                for p in subparts:
                    if '=' in p:
                        clean_lines.append(p)
            elif '=' in line:
                clean_lines.append(line)

        # Remove duplicates and format
        seen = {}
        for l in clean_lines:
            if '=' in l:
                k, v = l.split('=', 1)
                k = k.strip()
                v = v.strip().strip('"')
                # Prioritize longer values or non-empty
                if k not in seen or len(v) > len(seen[k]):
                    seen[k] = v

        # Forced keys if missing or broken
        if 'NEXTAUTH_URL' not in seen: seen['NEXTAUTH_URL'] = 'http://localhost:3000'
        if 'NEXTAUTH_SECRET' not in seen: seen['NEXTAUTH_SECRET'] = 'JAMPS_SEC_RECOVERED_8822'
        
        print(f"Keys found: {list(seen.keys())}")
        
        with open('.env.fixed', 'w') as f:
            for k, v in seen.items():
                if k in ['DATABASE_URL', 'GITHUB_TOKEN', 'GITHUB_ORG', 'EMAIL_PASS']:
                    f.write(f'{k}="{v}"\n')
                else:
                    f.write(f'{k}={v}\n')
        
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

if clean():
    import os
    os.replace('.env.fixed', '.env')
    print("Fixed .env")
