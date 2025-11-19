# Performance Optimierungen - Trading Bot

## Behobene Memory Leaks

Die folgenden Optimierungen wurden implementiert, um die `requestAnimationFrame` und `message` Handler Performance-Probleme zu beheben:

### 1. LiveChart Optimierungen

- **Debounce erhöht**: Von 100ms auf 200ms für weniger Updates
- **Strenge Datenlimitierung**: Chart-Daten werden strikt auf `timeRange` begrenzt
- **Periodische Cleanup**: Alte Trade-Marker werden alle 100 Updates gelöscht
- **Keine Animationen**: `isAnimationActive={false}` für alle Chart-Elemente
- **ResponsiveContainer Debounce**: Von 50ms auf 200ms erhöht

### 2. App.jsx Optimierungen

- **Trades-Limit**: Reduziert von 50 auf 30 Trades
- **Memory Cleanup**: State wird beim Unmount gelöscht
- **Performance Monitoring**: Automatische Überwachung der Speichernutzung

### 3. TradeLog Optimierungen

- **Limit reduziert**: Von 100 auf 50 Trades im State
- **API-Limit**: Von 50 auf 30 Trades beim Laden

### 4. Vite Config

- **Code Splitting**: Vendor und Charts in separate Chunks
- **React Optimization**: Babel-Konfiguration für bessere Performance

### 5. Performance Monitor

- Überwacht Speichernutzung alle 30 Sekunden
- Warnt bei hoher Speichernutzung (>50MB)
- Kritische Warnung bei >100MB

## Empfohlene Einstellungen

### Für beste Performance:

1. **Time Range**: 2-5 Minuten (120-300 Sekunden)
2. **Indicators**: Deaktivieren wenn nicht benötigt
3. **Smooth Mode**: Deaktivieren für bessere Performance

### Browser-Einstellungen:

- Chrome DevTools schließen im Production-Modus
- React DevTools Extension deaktivieren während langer Sessions
- Hardware-Beschleunigung aktivieren

## Monitoring

Öffnen Sie die Browser-Konsole, um Performance-Warnungen zu sehen:

- ⚡ = Normale Speichernutzung
- ⚠️ CRITICAL = Hohe Speichernutzung

## Bekannte Limits

Die App ist optimiert für:

- Maximal 30 gleichzeitige Trades im Speicher
- Maximal 300 Datenpunkte im Chart (5 Minuten bei 1s Updates)
- Automatische Bereinigung alter Daten

## Wenn Performance-Probleme auftreten

1. Seite neu laden (F5)
2. Time Range reduzieren
3. Indicators deaktivieren
4. Browser-Cache leeren
5. Trade Log mit "Reset" leeren
