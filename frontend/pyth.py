import base64
import codecs

encoded = "UkFOS0JPT0t7Y3J5cHRvX2JlZ2lubmVyfQ=="
decoded = base64.b64decode(encoded).decode("utf-8")

print(decoded)


encoded = "UkFOS0JPT0t7Y3J5cHRvX2JlZ2lubmVyfQ=="

raw = base64.b64decode(encoded)
print(raw)



encoded = "ENAXOBBX{ebg13_onfvp}"
decoded = codecs.decode(encoded, "rot_13")

print(decoded)

hex_text = "52414e4b424f4f4b7b6865785f62617369637d"

decoded = bytes.fromhex(hex_text).decode("utf-8")

print(decoded)