import uuid
from datetime import datetime
from .database import SessionLocal, engine, Base
from .models import User, Stock, Subscription


def test_database():
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try: 
        user1 = User(
        id=uuid.uuid4(),
        email="alice@example.com",
        password_hash="123"
    )
        user2 = User(
        id=uuid.uuid4(),
        email="bob@example.com",
        password_hash="456"
    )
        db.add(user1)
        db.add(user2)
        db.commit()
        print(f"create user: {user1.email}, {user2.email}\n")

        stock1 = Stock(ticker="AAPL", name="Apple Inc.")
        stock2 = Stock(ticker="GOOGL", name="Alphabet Inc.")
        stock3 = Stock(ticker="MSFT", name="Microsoft Corporation")
        db.add_all([stock1, stock2, stock3])
        db.commit()
        print(f"create stock\n")

        sub1 = Subscription(user_id=user1.id, ticker="AAPL")
        sub2 = Subscription(user_id=user1.id, ticker="GOOGL")
        sub3 = Subscription(user_id=user2.id, ticker="AAPL")
        sub4 = Subscription(user_id=user2.id, ticker="MSFT")
        db.add_all([sub1, sub2, sub3, sub4])
        db.commit()

        print("search user and their subscriptions:")
        user = db.query(User).filter_by(email="alice@example.com").first()
        print(f"user: {user.email} has subscriptions:")
        for sub in user.subscriptions:
            print(f"   - {sub.stock.ticker}: {sub.stock.name}")
        print()
    
    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback()
    
    finally:
        db.close()
       
if __name__ == "__main__":
    test_database()