import re
import os

def update_index():
    path = r'c:\Users\sahoo\OneDrive\Desktop\shree-shyam-project\index.html'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = content.replace("primary: '#f97316'", "primary: '#f59e0b'")
    content = content.replace("secondary: '#1e293b'", "secondary: '#0f172a'")
    content = content.replace("orange-500", "amber-500")
    content = content.replace("orange-600", "amber-600")
    content = content.replace("gray-50", "slate-100")
    content = content.replace("gray-800", "slate-900")
    content = content.replace("gray-600", "slate-500")
    content = content.replace("gray-500", "slate-500")
    content = content.replace("gray-400", "slate-400")
    content = content.replace("gray-300", "slate-300")
    content = content.replace("gray-200", "slate-200")
    content = content.replace("gray-100", "slate-100")
    content = content.replace("gray-900", "slate-900")
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def update_login():
    path = r'c:\Users\sahoo\OneDrive\Desktop\shree-shyam-project\login.html'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = content.replace("rgba(0, 0, 0, 0.65)", "rgba(15, 23, 42, 0.85)")
    content = content.replace("bg-amber-400", "bg-amber-500")
    content = content.replace("hover:bg-amber-500", "hover:bg-amber-600")
    content = content.replace("text-gray-900", "text-slate-900")
    content = content.replace("text-gray-200", "text-slate-200")
    content = content.replace("text-gray-300", "text-slate-300")
    content = content.replace("border-gray-300", "border-slate-300")
    content = content.replace("gray-400", "slate-400")
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

def update_admin():
    path = r'c:\Users\sahoo\OneDrive\Desktop\shree-shyam-project\admin.html'
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # colors
    content = content.replace("orange-600", "amber-500")
    content = content.replace("orange-500", "amber-500")
    content = content.replace("orange-50", "amber-50")
    content = content.replace("orange-100", "amber-100")
    
    content = content.replace("gray-800", "slate-900")
    content = content.replace("gray-700", "slate-700")
    content = content.replace("gray-600", "slate-500")
    content = content.replace("gray-500", "slate-500")
    content = content.replace("gray-400", "slate-400")
    content = content.replace("gray-300", "slate-300")
    content = content.replace("gray-200", "slate-200")
    content = content.replace("gray-100", "slate-200")
    content = content.replace("gray-50", "slate-100")
    
    # chart colors
    content = content.replace("#f97316", "#f59e0b")
    content = content.replace("249, 115, 22", "245, 158, 11")
    
    # badges
    content = re.sub(r'bg-(green|blue|purple|yellow)-100', 'bg-amber-100', content)
    content = re.sub(r'text-(green|blue|purple|yellow)-700', 'text-amber-900', content)
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == '__main__':
    update_index()
    update_login()
    update_admin()
    print("Updates applied.")
