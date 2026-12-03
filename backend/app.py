from fastapi import FastAPI

app= FastAPI()

@app.get('/')
def home():
   {'message':'hello world'}