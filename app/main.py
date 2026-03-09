from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import Optional, List
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io
import models
from database import engine, get_db

# Tabloları oluşturur
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Lib-Tech Gelişmiş Kütüphane Sistemi")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- BAŞLANGIÇ KATEGORİLERİNİ OLUŞTURMA FONKSİYONU ---
def create_initial_categories():
    db = Session(bind=engine)
    try:
        default_categories = ["Dünya Klasikleri", "Bilim Kurgu", "Kişisel Gelişim", "Tarih", "Yazılım"]
        for cat_name in default_categories:
            exists = db.query(models.Category).filter(models.Category.name == cat_name).first()
            if not exists:
                new_cat = models.Category(name=cat_name)
                db.add(new_cat)
        db.commit()
        print("Sistem: Başlangıç kategorileri kontrol edildi ve hazırlandı.")
    except Exception as e:
        print(f"Hata: Kategoriler oluşturulurken sorun çıktı: {e}")
    finally:
        db.close()

@app.on_event("startup")
def startup_event():
    create_initial_categories()

@app.get("/")
def read_root():
    return {"message": "Kütüphane Yönetim Sistemi API'sine Hoş Geldiniz!"}

# --- KATEGORİ LİSTELEME ---
@app.get("/categories")
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).all()

# --- KİTAP İŞLEMLERİ ---
@app.get("/books")
def get_books(db: Session = Depends(get_db)):
    return db.query(models.Book).all()

@app.post("/books")
def create_book(title: str, author: str, category_id: Optional[int] = None, db: Session = Depends(get_db)):
    if category_id:
        category = db.query(models.Category).filter(models.Category.id == category_id).first()
        if not category:
            raise HTTPException(status_code=404, detail="Geçersiz kategori ID'si")
            
    new_book = models.Book(title=title, author=author, category_id=category_id)
    db.add(new_book)
    db.commit()
    db.refresh(new_book)
    return new_book

@app.delete("/books/{book_id}")
def delete_book(book_id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book: raise HTTPException(status_code=404, detail="Kitap bulunamadı")
    db.delete(book)
    db.commit()
    return {"message": "Silindi"}

# --- ÖDÜNÇ VERME VE İADE ALMA ---
@app.patch("/books/{book_id}/borrow/{member_id}")
def borrow_book(book_id: int, member_id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    
    if not book: raise HTTPException(status_code=404, detail="Kitap bulunamadı")
    if not member: raise HTTPException(status_code=404, detail="Üye bulunamadı")
    if book.is_borrowed: raise HTTPException(status_code=400, detail="Kitap zaten ödünçte")

    book.is_borrowed = True
    book.owner_id = member_id
    db.commit()
    return {"message": "Kitap ödünç verildi", "owner": member.full_name}

@app.patch("/books/{book_id}/return")
def return_book(book_id: int, db: Session = Depends(get_db)):
    book = db.query(models.Book).filter(models.Book.id == book_id).first()
    if not book: raise HTTPException(status_code=404, detail="Kitap bulunamadı")

    book.is_borrowed = False
    book.owner_id = None
    db.commit()
    return {"message": "Kitap iade alındı"}

# --- ÜYE İŞLEMLERİ ---
@app.get("/members")
def get_members(db: Session = Depends(get_db)):
    return db.query(models.Member).all()

@app.post("/members")
def create_member(full_name: str, email: str, phone: str, db: Session = Depends(get_db)):
    new_member = models.Member(full_name=full_name, email=email, phone=phone)
    db.add(new_member)
    db.commit()
    db.refresh(new_member)
    return new_member

@app.delete("/members/{member_id}")
def delete_member(member_id: int, db: Session = Depends(get_db)):
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member: raise HTTPException(status_code=404, detail="Üye bulunamadı")
    db.delete(member)
    db.commit()
    return {"message": "Üye silindi"}

# --- EXCEL İLE TOPLU KİTAP YÜKLEME (GÜNCELLENDİ) ---
@app.post("/books/upload-excel")
async def upload_excel(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        contents = await file.read()
        # openpyxl yüklü olmalıdır: pip install openpyxl
        df = pd.read_excel(io.BytesIO(contents))
        df.columns = [c.strip().lower() for c in df.columns]
        
        if 'title' not in df.columns or 'author' not in df.columns:
            raise HTTPException(
                status_code=400, 
                detail="Excel dosyası 'title' ve 'author' sütunlarını içermelidir!"
            )

        added_books_count = 0
        for _, row in df.iterrows():
            if pd.isna(row['title']) or pd.isna(row['author']):
                continue
            
            # Excel'de category_id sütunu varsa al, yoksa None yap
            excel_cat_id = None
            if 'category_id' in df.columns and not pd.isna(row['category_id']):
                try:
                    excel_cat_id = int(row['category_id'])
                except:
                    excel_cat_id = None
                
            new_book = models.Book(
                title=str(row['title']),
                author=str(row['author']),
                is_borrowed=False,
                owner_id=None,
                category_id=excel_cat_id 
            )
            db.add(new_book)
            added_books_count += 1
        
        db.commit()
        return {"message": f"{added_books_count} adet kitap başarıyla eklendi."}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Hata oluştu: {str(e)}")