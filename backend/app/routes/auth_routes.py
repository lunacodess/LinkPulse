from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.dependencies import (
    get_current_user,
    get_db,
    is_unique_violation,
    set_rls_context,
)
from app.models.user import User
from app.schemas.auth import TokenResponse, UserProfileResponse, UserRegister
from app.services.auth_service import (
    create_access_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register")
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    normalized_email = user_data.email.strip().lower()

    # Mark this transaction as an unauthenticated register flow scoped strictly
    # to the normalized email being created so INSERT ... RETURNING can only
    # return the newly registered row. Duplicate detection relies on the global
    # uq_users_email constraint because RLS hides other users' rows.
    set_rls_context(db, auth_flow="register", register_email=normalized_email)

    new_user = User(
        email=normalized_email,
        hashed_password=hash_password(user_data.password),
    )

    try:
        db.add(new_user)
        db.flush()
        user_id = new_user.id
        email = new_user.email
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if is_unique_violation(
            exc,
            constraint_name="uq_users_email",
            sqlite_target="users.email",
        ):
            raise HTTPException(
                status_code=409,
                detail="Email is already registered.",
            ) from exc
        raise

    return {
        "message": "User registered successfully.",
        "user_id": user_id,
        "email": email,
    }


@router.post("/login", response_model=TokenResponse)
def login_user(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    normalized_email = form_data.username.strip().lower()

    # Scope SELECT strictly to the single normalized email row under RLS.
    set_rls_context(db, auth_flow="login", login_email=normalized_email)

    user = db.query(User).filter(
        User.email == normalized_email,
    ).first()

    if not user or not verify_password(
        form_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    access_token = create_access_token(
        data={"sub": str(user.id)},
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


@router.get("/me", response_model=UserProfileResponse)
def get_authenticated_user_profile(
    current_user: User = Depends(get_current_user),
):
    return current_user
