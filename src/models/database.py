"""
CS2 Skin Trading Database Models

Este módulo define os modelos de dados para o sistema de trading de skins CS2.
Utiliza SQLAlchemy como ORM para gerenciar as operações do banco de dados.

Classes:
    Skin: Representa uma skin de CS2 com suas propriedades básicas
    Listing: Representa um listing de venda/leilão no CSFloat
    StickerApplication: Representa stickers aplicados em skins
    Alert: Sistema de alertas para monitoramento de preços
    User: Usuários do sistema (para futuras implementações)

Author: CS2 Skin Tracker Team
Version: 2.0.0
"""

from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import os
from dotenv import load_dotenv
import logging

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Carregar variáveis de ambiente
load_dotenv()

# Base declarativa para todos os modelos
Base = declarative_base()

class Skin(Base):
    """
    Modelo que representa uma skin de CS2.
    
    Esta classe armazena todas as informações básicas de uma skin, incluindo
    seus identificadores únicos, propriedades visuais e metadados do jogo.
    
    Attributes:
        id (int): Chave primária auto-incrementada
        market_hash_name (str): Nome único da skin no Steam Market (máx 500 chars)
        item_name (str): Nome do item base (ex: "AK-47", "AWP") (máx 200 chars)
        wear_name (str): Condição da skin (ex: "Factory New") (máx 50 chars)
        def_index (int): Índice de definição do item no jogo
        paint_index (int): Índice da pintura/padrão da skin
        rarity (int): Nível de raridade (0-7, onde 7 = mais raro)
        quality (int): Qualidade do item no sistema Steam
        collection (str): Coleção à qual a skin pertence (máx 200 chars)
        description (str): Descrição detalhada da skin
        icon_url (str): URL da imagem/ícone da skin (máx 500 chars)
        is_stattrak (bool): Se a skin possui contador StatTrak
        is_souvenir (bool): Se a skin é uma versão Souvenir
        created_at (datetime): Timestamp de criação do registro
        updated_at (datetime): Timestamp da última atualização
        
    Relationships:
        listings: Lista de todos os listings desta skin
        alerts: Lista de alertas configurados para esta skin
    """
    __tablename__ = 'skins'
    
    # Identificador único
    id = Column(Integer, primary_key=True, comment="Chave primária auto-incrementada")
    
    # Identificadores da skin
    market_hash_name = Column(String(500), unique=True, nullable=False, 
                             comment="Nome único da skin no Steam Market")
    item_name = Column(String(200), comment="Nome do item base (ex: AK-47)")
    wear_name = Column(String(50), comment="Condição da skin (ex: Factory New)")
    
    # Identificadores do jogo
    def_index = Column(Integer, comment="Índice de definição do item no CS2")
    paint_index = Column(Integer, comment="Índice da pintura/padrão da skin")
    
    # Propriedades da skin
    rarity = Column(Integer, comment="Nível de raridade (0-7)")
    quality = Column(Integer, comment="Qualidade do item no sistema Steam")
    collection = Column(String(200), comment="Coleção à qual pertence")
    description = Column(Text, comment="Descrição detalhada da skin")
    icon_url = Column(String(500), comment="URL da imagem da skin")
    
    # Flags especiais
    is_stattrak = Column(Boolean, default=False, comment="Possui contador StatTrak")
    is_souvenir = Column(Boolean, default=False, comment="É versão Souvenir")
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, comment="Data de criação")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, 
                       comment="Data da última atualização")
    
    # Relacionamentos
    prices = relationship('Price', back_populates='skin', cascade='all, delete-orphan')
    alerts = relationship('Alert', back_populates='skin', cascade='all, delete-orphan')

class Price(Base):
    """Histórico de preços coletados do Steam Market (e futuramente de outros marketplaces)."""
    __tablename__ = 'prices'

    id = Column(Integer, primary_key=True)
    skin_id = Column(Integer, ForeignKey('skins.id'), nullable=False)
    source = Column(String(50), nullable=False, default='steam')  # 'steam', 'csfloat', 'pricempire'
    price_median = Column(Float)
    price_min = Column(Float)
    price_max = Column(Float)
    volume = Column(Integer)
    currency = Column(String(10), default='USD')
    collected_at = Column(DateTime, default=datetime.utcnow)

    skin = relationship('Skin', back_populates='prices')

class Alert(Base):
    __tablename__ = 'alerts'

    id = Column(Integer, primary_key=True)
    skin_id = Column(Integer, ForeignKey('skins.id'))
    alert_type = Column(String(50))  # 'price_drop', 'price_rise', 'volume_spike'
    threshold_value = Column(Float)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    skin = relationship('Skin', back_populates='alerts')


# Database configuration
def get_database_url():
    """Get database URL from environment or use SQLite as fallback"""
    if os.getenv('DATABASE_URL'):
        return os.getenv('DATABASE_URL')
    return 'sqlite:///./data/skins_saas.db'

def get_engine():
    """Create database engine"""
    database_url = get_database_url()
    return create_engine(database_url)

def create_tables():
    """Create all tables"""
    engine = get_engine()
    Base.metadata.create_all(engine)
    return engine

def get_session():
    """Get database session"""
    engine = get_engine()
    Session = sessionmaker(bind=engine)
    return Session() 