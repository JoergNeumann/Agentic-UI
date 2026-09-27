using System.ComponentModel;

/// <summary>Die Daten, die der Client als Bordkarte darstellt.</summary>
public record BoardingPass(
    string Passenger,
    string FlightNumber,
    string From,
    string FromCity,
    string To,
    string ToCity,
    DateTime Departure,
    DateTime Arrival,
    string Gate,
    string Seat,
    string Status,      // "Pünktlich", "Boarding", "Verspätet", "Gestrichen"
    int DelayMinutes);

/// <summary>
/// Simuliertes Fluginformationssystem. In einer echten Anwendung käme
/// der Flugstatus z. B. aus einer Airline- oder Flughafen-API.
/// </summary>
public static class FlightService
{
    [Description("Liefert die Bordkarte inklusive aktuellem Flugstatus für eine Flugnummer, z. B. LH400.")]
    public static BoardingPass? GetBoardingPass(
        [Description("Die Flugnummer, z. B. LH400")] string flightNumber)
    {
        // Zeiten relativ zu "jetzt", damit die Demo immer aktuell aussieht
        var now = DateTime.Now;
        var today = now.Date.AddHours(now.Hour);

        BoardingPass[] flights =
        [
            new("Max Mustermann", "LH400",  "FRA", "Frankfurt", "JFK", "New York",
                today.AddMinutes(90),  today.AddMinutes(90 + 525), "B44", "12A", "Pünktlich", 0),
            new("Erika Musterfrau", "LH2010", "MUC", "München", "HAM", "Hamburg",
                today.AddMinutes(30),  today.AddMinutes(30 + 75),  "G12", "3C",  "Boarding", 0),
            new("Max Mustermann", "LH1166", "FRA", "Frankfurt", "LIS", "Lissabon",
                today.AddMinutes(120), today.AddMinutes(120 + 180), "A26", "21F", "Verspätet", 45),
            new("Erika Musterfrau", "LH172",  "FRA", "Frankfurt", "TXL", "Berlin",
                today.AddMinutes(60),  today.AddMinutes(60 + 70),  "-",   "7D",  "Gestrichen", 0),
        ];

        var normalized = flightNumber.Replace(" ", "").ToUpperInvariant();
        return flights.FirstOrDefault(f => f.FlightNumber == normalized);
    }
}
