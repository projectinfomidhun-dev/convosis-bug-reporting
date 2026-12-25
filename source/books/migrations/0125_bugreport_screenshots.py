from django.db import migrations, models


def migrate_screenshot_to_screenshots(apps, schema_editor):
    BugReport = apps.get_model('books', 'BugReport')
    for report in BugReport.objects.exclude(screenshot='').iterator():
        report.screenshots = [report.screenshot]
        report.save(update_fields=['screenshots'])


class Migration(migrations.Migration):

    dependencies = [
        ('books', '0124_bugreport_bug_number'),
    ]

    operations = [
        migrations.AddField(
            model_name='bugreport',
            name='screenshots',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.RunPython(migrate_screenshot_to_screenshots, migrations.RunPython.noop),
    ]
