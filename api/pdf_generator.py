from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.units import cm
import io
from datetime import datetime

def generate_report(data: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    elements = []

    title_style = ParagraphStyle('Title', fontSize=20, fontName='Helvetica-Bold',
        textColor=colors.HexColor('#534AB7'), spaceAfter=6)
    elements.append(Paragraph("MedDetect AI — Rapport Dermatologique", title_style))
    elements.append(Spacer(1, 0.3*cm))
    elements.append(Paragraph(f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')}", styles['Normal']))
    elements.append(Spacer(1, 0.5*cm))

    result_data = [
        ['Champ', 'Valeur'],
        ['Maladie détectée', str(data.get('disease', ''))],
        ['Score de confiance', f"{data.get('confidence', 0)}%"],
        ['Niveau de risque', str(data.get('risk_level', ''))],
        ['Zone analysée', str(data.get('zone', 'Non spécifiée'))],
        ['Mode d\'analyse', str(data.get('mode', ''))],
    ]

    table = Table(result_data, colWidths=[6*cm, 10*cm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#534AB7')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('BACKGROUND', (0, 1), (0, -1), colors.HexColor('#EEEDFE')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#d3d1c7')),
        ('PADDING', (0, 0), (-1, -1), 8),
        ('ROWBACKGROUNDS', (1, 1), (-1, -1), [colors.white, colors.HexColor('#f8f7ff')]),
    ]))
    elements.append(table)
    elements.append(Spacer(1, 0.8*cm))

    elements.append(Paragraph("<b>Recommandations médicales :</b>", styles['Heading2']))
    elements.append(Spacer(1, 0.3*cm))
    for rec in data.get('recommendations', []):
        elements.append(Paragraph(f"• {rec}", styles['Normal']))
        elements.append(Spacer(1, 0.15*cm))

    elements.append(Spacer(1, 1*cm))
    disclaimer_style = ParagraphStyle('Disclaimer', fontSize=9, textColor=colors.grey, fontName='Helvetica-Oblique')
    elements.append(Paragraph(
        "Ce rapport est généré par une IA à titre indicatif uniquement. "
        "Il ne remplace pas un avis médical professionnel. "
        "Consultez un dermatologue pour un diagnostic officiel.",
        disclaimer_style
    ))

    doc.build(elements)
    return buffer.getvalue()