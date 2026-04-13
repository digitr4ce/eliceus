from datetime import datetime

_counter = 0


def revision_number():
    global _counter
    _counter += 1
    return f"{datetime.now().strftime('%Y%m%d')}_{_counter:04d}"
