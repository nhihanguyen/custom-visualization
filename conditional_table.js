looker.plugins.visualizations.add({
  id: "conditional_table",
  label: "Conditional Table",

  // These appear in the viz settings panel in Looker
  options: {
    hide_empty_columns: {
      type: "boolean",
      label: "Hide columns where all values are empty",
      default: true,
      order: 1
    },
    hide_zero_columns: {
      type: "boolean",
      label: "Hide columns where all values are zero",
      default: false,
      order: 2
    }
  },

  create: function (element, config) {
    element.innerHTML = `
      <style>
        .ct-table { border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 12px; }
        .ct-table th, .ct-table td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; }
        .ct-table th { background: #f5f5f5; }
      </style>
      <div class="ct-root"></div>
    `;
  },

  updateAsync: function (data, element, config, queryResponse, details, done) {
    // 1. Collect all columns in the query
    const fields = [
      ...queryResponse.fields.dimension_like,
      ...queryResponse.fields.measure_like
    ];

    // 2. Filter columns based on the data  <-- YOUR REQUIREMENT LIVES HERE
    const visibleFields = fields.filter(function (field) {
      const values = data.map(function (row) {
        const cell = row[field.name];
        return cell ? cell.value : null;
      });

      if (config.hide_empty_columns) {
        const allEmpty = values.every(v => v === null || v === undefined || v === "");
        if (allEmpty) return false;
      }

      if (config.hide_zero_columns) {
        const allZero = values.every(v => v === 0 || v === null);
        if (allZero) return false;
      }

      return true; // keep the column
    });

    // 3. Handle the edge case where nothing survives
    const root = element.querySelector(".ct-root");
    if (visibleFields.length === 0) {
      root.innerHTML = "<p>All columns were hidden by the current rules.</p>";
      done();
      return;
    }

    // 4. Build the HTML table from the surviving columns
    const headerHtml = visibleFields
      .map(f => "<th>" + (f.label_short || f.label) + "</th>")
      .join("");

    const bodyHtml = data
      .map(function (row) {
        const cells = visibleFields
          .map(function (f) {
            const cell = row[f.name];
            const text = cell ? (cell.rendered != null ? cell.rendered : cell.value) : "";
            return "<td>" + (text == null ? "" : text) + "</td>";
          })
          .join("");
        return "<tr>" + cells + "</tr>";
      })
      .join("");

    root.innerHTML =
      '<table class="ct-table"><thead><tr>' + headerHtml +
      "</tr></thead><tbody>" + bodyHtml + "</tbody></table>";

    // 5. Tell Looker you're finished rendering
    done();
  }
});
