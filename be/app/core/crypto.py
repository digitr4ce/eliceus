import base64
import os

from cryptography.fernet import Fernet


def _get_or_create_key() -> bytes:
    key = os.environ.get("ENCRYPTION_KEY", "")
    if key:
        return base64.urlsafe_b64decode(key.encode())
    generated = Fernet.generate_key()
    import warnings

    warnings.warn(
        "ENCRYPTION_KEY not set. Generated a transient key — "
        "encrypted data will be lost on restart. Set ENCRYPTION_KEY in your .env.",
        stacklevel=2,
    )
    return generated


# TODO: Everything under here is sloppy.
_fernet: Fernet | None = None

def _get_fernet() -> Fernet:
    global _fernet
    if _fernet is None:
        _fernet = Fernet(_get_or_create_key())
    return _fernet


def encrypt_value(plain: str) -> str:
    return _get_fernet().encrypt(plain.encode()).decode()


def decrypt_value(cipher: str) -> str:
    return _get_fernet().decrypt(cipher.encode()).decode()


# TODO: What does this do exactly? Because this feels off.
def mask_key(key: str) -> str:
    if len(key) <= 8:
        return "***"
    return key[:4] + "..." + key[-3:]
