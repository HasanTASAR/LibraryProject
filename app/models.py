from sqlalchemy import Column, Integer, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True) # Örn: "Yazılım", "Bilim Kurgu"
    
    # Bu kategoriye ait kitapları listelemek için ilişki
    books = relationship("Book", back_populates="category")

class Book(Base):
    __tablename__ = "books"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    author = Column(String)
    is_borrowed = Column(Boolean, default=False)
    owner_id = Column(Integer, nullable=True)
    
    # YENİ: Kategori bağlantısı (Foreign Key)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    
    # Kategori nesnesine erişmek için ilişki
    category = relationship("Category", back_populates="books")


class Member(Base):
    __tablename__ = "members"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String)
    email = Column(String, unique=True)
    phone = Column(String)