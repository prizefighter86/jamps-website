
with open('.env', 'rb') as f:
    data = f.read()

print(f"Data length: {len(data)}")
print(f"Sample: {data[:200]}")
# Replace null bytes and see
clean = data.replace(b'\x00', b'').decode('utf-8', errors='ignore')
print("--- Cleaned ---")
for line in clean.split('\n'):
    if '=' in line:
        print(line.strip())
