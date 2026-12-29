-- Which items should inspectors accept?
--
-- One row per accepted item: what it is, what the store keeps if it sells, and whether
-- it sold within 90 days of hitting the floor. analysis/intake_model.py learns from these.
-- Items stocked less than 90 days ago are left out because we don't know their outcome
-- yet, and so are inspectors with fewer than three accepted items.

SELECT
    i.Item_ID,
    i.Item_Type,
    COALESCE(i.Brand, 'Unbranded') AS Brand,
    i.Era,
    i.Style,
    COALESCE(cl.Fabric, 'N/A') AS Fabric,
    ii.Initial_Price,
    n.Intake_Type,
    n.Inspector_ID,
    COALESCE(ca.Commission_Rate, 1.00) AS Store_Share,
    st.Date_Stocked,
    DATEDIFF(COALESCE(s.Sale_Date, @as_of), st.Date_Stocked) AS Days_On_Floor,
    CASE WHEN DATEDIFF(s.Sale_Date, st.Date_Stocked) <= 90 THEN 1 ELSE 0 END AS Sold_90d,
    ROUND(COALESCE(l.Sale_Price, 0) * COALESCE(ca.Commission_Rate, 1.00), 2) AS Store_Margin
FROM Item i
JOIN Inventory_Item ii ON ii.Item_ID = i.Item_ID
JOIN Intake n ON n.Intake_ID = ii.Intake_ID
JOIN (
    SELECT Item_ID, MIN(Date_Stocked) AS Date_Stocked
    FROM Stocks
    GROUP BY Item_ID
) st ON st.Item_ID = i.Item_ID
LEFT JOIN Clothing cl ON cl.Item_ID = i.Item_ID
LEFT JOIN Consignor_Agreement ca ON ca.Agreement_ID = ii.Agreement_ID
LEFT JOIN Sale_Line_Item l ON l.Item_ID = i.Item_ID
LEFT JOIN Sale s ON s.Sale_ID = l.Sale_ID
WHERE DATEDIFF(@as_of, st.Date_Stocked) >= 90
  AND n.Inspector_ID IN (
      SELECT n2.Inspector_ID
      FROM Intake n2
      JOIN Inventory_Item ii2 ON ii2.Intake_ID = n2.Intake_ID
      GROUP BY n2.Inspector_ID
      HAVING COUNT(*) >= 3
  )
ORDER BY n.Inspector_ID, i.Item_ID;
