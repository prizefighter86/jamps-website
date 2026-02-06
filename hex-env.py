
import binascii
with open('.env', 'rb') as f:
    data = f.read()
print(binascii.hexlify(data).decode())
