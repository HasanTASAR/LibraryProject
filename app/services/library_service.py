# app/services/library_service.py

class LibraryService:
    def __init__(self, repository):
        # Katmanlı Mimari kuralı: Service, Repository'yi kullanır.
        self.repository = repository

    def borrow_book(self, book_id):
        # 1. Kitabı depoda bul
        all_books = self.repository.get_all()
        book = next((b for b in all_books if b.id == book_id), None)

        # 2. İş mantığı kurallarını uygula
        if book is None:
            return "Hata: Kitap bulunamadı!"
        
        if not book.is_available:
            return f"Hata: '{book.title}' zaten ödünç verilmiş!"

        # 3. Kitabı ödünç ver (durumunu güncelle)
        book.is_available = False
        return f"Başarılı: '{book.title}' ödünç verildi. Keyifli okumalar!"