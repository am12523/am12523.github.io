-- Who should hear about a new arrival?
--
-- One row per customer, era and style: how often they bought or rented it, what they
-- spent, and how long ago. analysis/match_customers.py turns these rows into scores.
-- Customers with a single purchase or rental are left out.

SELECT
    h.Customer_ID,
    CONCAT(c.First_Name, ' ', c.Last_Name) AS Customer_Name,
    i.Era,
    i.Style,
    COUNT(*) AS Interactions,
    SUM(CASE WHEN h.Kind = 'purchase' THEN 1 ELSE 0 END) AS Purchases,
    SUM(CASE WHEN h.Kind = 'rental' THEN 1 ELSE 0 END) AS Rentals,
    SUM(h.Amount) AS Spend,
    DATEDIFF(@as_of, MAX(h.Event_Date)) AS Days_Since_Last
FROM (
    SELECT s.Customer_ID, l.Item_ID, s.Sale_Date AS Event_Date, l.Sale_Price AS Amount, 'purchase' AS Kind
    FROM Sale s
    JOIN Sale_Line_Item l ON l.Sale_ID = s.Sale_ID
    UNION ALL
    SELECT Customer_ID, Item_ID, Rental_Date, Rental_Rate, 'rental'
    FROM Rents
) h
JOIN Customer c ON c.Customer_ID = h.Customer_ID
JOIN Item i ON i.Item_ID = h.Item_ID
WHERE h.Customer_ID IN (
    SELECT e.Customer_ID
    FROM (
        SELECT s.Customer_ID
        FROM Sale s
        JOIN Sale_Line_Item l ON l.Sale_ID = s.Sale_ID
        UNION ALL
        SELECT Customer_ID FROM Rents
    ) e
    GROUP BY e.Customer_ID
    HAVING COUNT(*) >= 2
)
GROUP BY h.Customer_ID, c.First_Name, c.Last_Name, i.Era, i.Style
ORDER BY h.Customer_ID, Interactions DESC, Spend DESC;
