from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0006_rename_users_autht_user_id_7e0a7e_idx_users_autht_user_id_c1eeb0_idx_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="hide_budget_snapshot",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="user",
            name="hide_due_soon",
            field=models.BooleanField(default=False),
        ),
    ]
