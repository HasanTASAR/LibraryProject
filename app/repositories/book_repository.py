# app/repositories/book_repository.py

class BookRepository:
    def __init__(self):
        self.books = []  # Kitapların tutulacağı liste

    def add(self, book):
        self.books.append(book)
        return book

    def get_all(self):
        return self.books