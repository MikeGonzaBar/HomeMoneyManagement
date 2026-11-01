#!/usr/bin/env python
"""
Script to create a Django superuser for admin access.
Run this script to create an admin user for the Django admin interface.
"""

import os
import sys
import django
from django.contrib.auth import get_user_model

# Add the project directory to Python path
sys.path.append('/HomeMoneyManagement')

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'MoneyManagement.settings')
django.setup()

def create_superuser() -> None:
    """Create a superuser for Django admin access."""
    User = get_user_model()
    
    # Check if superuser already exists
    if User.objects.filter(is_superuser=True).exists():
        print("Superuser already exists!")
        return
    
    # Default credentials for Docker environment
    username = os.getenv("DJANGO_SUPERUSER_USERNAME", "admin")
    email = os.getenv("DJANGO_SUPERUSER_EMAIL", "admin@example.com")
    password = os.getenv("DJANGO_SUPERUSER_PASSWORD", "admin123")
    
    try:
        superuser = User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            first_name="Admin",
            last_name="User"
        )
        print(f"Superuser '{username}' created successfully!")
        print(f"You can now access the admin interface at: http://localhost:{os.getenv('API_HOST_PORT', '8000')}/admin/")
        print(f"Username: {username}")
        print(f"Password: {password}")
    except Exception as e:
        print(f"Error creating superuser: {e}")

if __name__ == "__main__":
    create_superuser()
