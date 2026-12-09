# Runs the habanero meter page (127.0.0.1:8099) in the foreground. Used by task MeterView via run-guarded.ps1.
& 'C:\Python312\python.exe' 'F:\Programming\williams-home-library\mac-studio\bin\meter_view.py'
exit $LASTEXITCODE
