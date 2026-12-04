from fastapi import APIRouter

auth=APIRouter(prefix="auth",tags=["Auth"])

@auth.post('/login')
def login():
    pass
@auth.post('/register')
def register():
    pass
@auth.post('/logout')
def logout():
    pass