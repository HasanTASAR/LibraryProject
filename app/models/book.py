# app/models/book.py

class Book:
    def __init__(self, id, title, author, isbn):
        self.id = id               # Kitap ID
        self.title = title         # Kitap Adı
        self.author = author       # Yazarı
        self.isbn = isbn           # ISBN No
        self.is_available = True   # Varsayılan: Mevcut

    def get_details(self):
        status = "Mevcut" if self.is_available else "Ödünçte"
        return f"[{self.id}] {self.title} - {self.author} ({status})"