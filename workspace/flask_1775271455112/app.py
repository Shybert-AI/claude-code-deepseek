import os
import pandas as pd
import matplotlib
import matplotlib.pyplot as plt
from flask import Flask, render_template, send_file
import sys

app = Flask(__name__)

def check_chinese_font():
    fonts = matplotlib.font_manager.findSystemFonts(fontpaths=None, fontext='ttf')
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'SimSun', 'KaiTi', 'FangSong']
    for font in fonts:
        font_name = os.path.splitext(os.path.basename(font))[0]
        if font_name in chinese_fonts:
            return True
    return False

def generate_chart():
    try:
        file_path = '../sales_data.xlsx'
        df = pd.read_excel(file_path)
        
        date_col = None
        sales_col = None
        
        for col in df.columns:
            col_str = str(col).lower()
            if 'date' in col_str or '时间' in col_str or '日期' in col_str:
                date_col = col
            if 'sales' in col_str or '销售' in col_str or '金额' in col_str or '收入' in col_str:
                sales_col = col
        
        if date_col is None or sales_col is None:
            raise ValueError("无法识别日期和销售列")
        
        df[date_col] = pd.to_datetime(df[date_col])
        df = df.sort_values(by=date_col)
        
        plt.figure(figsize=(12, 6))
        
        has_chinese_font = check_chinese_font()
        
        if has_chinese_font:
            matplotlib.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'SimSun']
            matplotlib.rcParams['axes.unicode_minus'] = False
            title = '销售趋势图'
            xlabel = '日期'
            ylabel = '销售额'
        else:
            title = 'Sales Trend'
            xlabel = 'Date'
            ylabel = 'Sales'
        
        plt.plot(df[date_col], df[sales_col], marker='o', linewidth=2, markersize=6)
        plt.title(title, fontsize=16, fontweight='bold')
        plt.xlabel(xlabel, fontsize=12)
        plt.ylabel(ylabel, fontsize=12)
        plt.grid(True, alpha=0.3)
        plt.xticks(rotation=45)
        plt.tight_layout()
        
        output_path = './output.png'
        plt.savefig(output_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        return True, None
    except Exception as e:
        return False, str(e)

@app.route('/')
def index():
    success, error = generate_chart()
    
    if success:
        return render_template('index.html', chart_generated=True, error=None)
    else:
        return render_template('index.html', chart_generated=False, error=error)

@app.route('/chart')
def get_chart():
    return send_file('./output.png', mimetype='image/png')

if __name__ == '__main__':
    if not os.path.exists('templates'):
        os.makedirs('templates')
    
    index_html = '''
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sales Data Visualization</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            text-align: center;
            margin-bottom: 30px;
        }
        .chart-container {
            text-align: center;
            margin: 30px 0;
        }
        .chart-container img {
            max-width: 100%;
            height: auto;
            border: 1px solid #ddd;
            border-radius: 5px;
        }
        .error {
            color: #d32f2f;
            background-color: #ffebee;
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid #d32f2f;
            margin: 20px 0;
        }
        .info {
            color: #1976d2;
            background-color: #e3f2fd;
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid #1976d2;
            margin: 20px 0;
        }
        .button {
            display: inline-block;
            background-color: #4CAF50;
            color: white;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 5px;
            margin: 10px;
            border: none;
            cursor: pointer;
            font-size: 16px;
        }
        .button:hover {
            background-color: #45a049;
        }
        .button-container {
            text-align: center;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Sales Data Visualization</h1>
        
        {% if error %}
        <div class="error">
            <strong>Error:</strong> {{ error }}
        </div>
        {% endif %}
        
        <div class="info">
            <p><strong>Data Source:</strong> ../sales_data.xlsx</p>
            <p><strong>Output File:</strong> ./output.png</p>
            <p><strong>Instructions:</strong> The system automatically detects Chinese/English column names and adjusts the chart labels accordingly.</p>
        </div>
        
        {% if chart_generated %}
        <div class="chart-container">
            <h2>Generated Chart</h2>
            <img src="/chart" alt="Sales Trend Chart">
        </div>
        {% endif %}
        
        <div class="button-container">
            <button class="button" onclick="location.reload()">Regenerate Chart</button>
            {% if chart_generated %}
            <a href="/chart" class="button" download="output.png">Download Chart</a>
            {% endif %}
        </div>
    </div>
</body>
</html>
'''
    
    with open('templates/index.html', 'w', encoding='utf-8') as f:
        f.write(index_html)
    
    app.run(debug=True, port=5000)
