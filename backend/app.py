from fastapi import FastAPI
from models.model import Base
app= FastAPI()

@app.get('/')
def home():
   return {'message':'hello world'}
