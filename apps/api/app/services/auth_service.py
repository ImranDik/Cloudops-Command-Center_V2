from werkzeug.security import check_password_hash

from ..models import User


def authenticate_user(username, password):
    user = User.query.filter_by(username=username).first()

    if user is None:
        return None

    if not check_password_hash(user.password_hash, password):
        return None

    return user