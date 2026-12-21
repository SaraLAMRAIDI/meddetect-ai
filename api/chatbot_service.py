# chatbot_service.py
import json
import os
import pandas as pd
from datetime import datetime

# Charger le dataset pour avoir les infos maladies (chemin résolu depuis la racine du projet)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR)
df = pd.read_csv(os.path.join(PROJECT_ROOT, "data", "dermatology_dataset_50_diseases_PERFECT.csv"))

class ChatbotMedical:
    def __init__(self):
        self.conversations = []
        self.load_knowledge_base()
    
    def load_knowledge_base(self):
        """Charge les connaissances médicales depuis le dataset"""
        self.diseases = {}
        for _, row in df.iterrows():
            maladie = row['disease']
            self.diseases[maladie] = {
                'symptoms': row.get('symptoms', ''),
                'severity': row.get('severity', 'Inconnue'),
                'description': row.get('description', ''),
                'treatment': row.get('treatment', '')
            }
    
    def detect_intent(self, message):
        """Détecte l'intention de l'utilisateur"""
        message = message.lower()
        
        if any(mot in message for mot in ['bonjour', 'salut', 'hello', 'bonsoir']):
            return "salutation"
        elif any(mot in message for mot in ['symptôme', 'symptomes', 'mal', 'douleur', 'bouton', 'rougeur', 'démangeaison']):
            return "symptomes"
        elif any(mot in message for mot in ['maladie', 'maladie', 'diagnostic', 'eczéma', 'psoriasis', 'acné', 'mélanome']):
            return "maladie"
        elif any(mot in message for mot in ['traitement', 'soigner', 'médicament', 'crème', 'soin']):
            return "traitement"
        elif any(mot in message for mot in ['médecin', 'dermatologue', 'consultation', 'urgence', 'grave']):
            return "alerte"
        elif any(mot in message for mot in ['merci', 'thanks', 'merci beaucoup']):
            return "remerciement"
        elif any(mot in message for mot in ['aide', 'help', 'peux-tu', 'que faire']):
            return "aide"
        else:
            return "inconnu"
    
    def get_disease_info(self, disease_name):
        """Récupère les infos d'une maladie"""
        disease_name = disease_name.lower().capitalize()
        for disease in self.diseases:
            if disease_name.lower() in disease.lower():
                return self.diseases[disease]
        return None
    
    def search_by_symptoms(self, symptoms_keywords):
        """Recherche les maladies correspondant aux symptômes"""
        results = []
        for disease, info in self.diseases.items():
            if any(symptom in info['symptoms'].lower() for symptom in symptoms_keywords):
                results.append(disease)
        return results[:3]  # Top 3
    
    def generate_response(self, message, user_context=None):
        """Génère une réponse contextuelle"""
        intent = self.detect_intent(message)
        
        responses = {
            "salutation": [
                "Bonjour ! Je suis votre assistant médical IA. Comment puis-je vous aider ?",
                "Hello ! Je suis là pour répondre à vos questions sur les maladies de peau. Que voulez-vous savoir ?"
            ],
            "aide": [
                "Je peux vous aider à :\n• Comprendre vos symptômes\n• Identifier des maladies possibles\n• Vous donner des conseils de soin\n• Vous dire quand consulter un médecin\n\nQue souhaitez-vous faire ?"
            ],
            "symptomes": [
                self.analyze_symptoms(message),
                "Pouvez-vous me décrire plus précisément vos symptômes ? (localisation, durée, intensité)"
            ],
            "maladie": [
                self.search_disease(message),
                "Quelle maladie souhaitez-vous connaître plus en détail ?"
            ],
            "traitement": [
                self.suggest_treatment(message),
                "Pour quel problème cherchez-vous un traitement ? Décrivez-moi vos symptômes."
            ],
            "alerte": [
                "⚠️ Si vous avez des symptômes graves comme :\n• Lésion qui saigne\n• Changement rapide de taille/couleur\n• Douleur intense\n→ Consultez un dermatologue RAPIDEMENT !\n\nJe peux vous aider à trouver un médecin proche si vous voulez.",
                "🚨 Attention : si vous suspectez un mélanome ou une infection grave, ne tardez pas à consulter. Voulez-vous que je vous donne les signes d'alerte ?"
            ],
            "remerciement": [
                "Avec plaisir ! Prenez soin de vous. N'hésitez pas si vous avez d'autres questions.",
                "Je suis là pour vous aider. Bonne journée et attention à votre peau ! 😊"
            ],
            "inconnu": [
                "Je n'ai pas bien compris. Pouvez-vous reformuler ? Je peux vous aider sur :\n• Les symptômes cutanés\n• Les maladies de peau\n• Les traitements\n• Quand consulter un médecin",
                "Désolé, je suis spécialisé dans les maladies dermatologiques. Pouvez-vous préciser votre question ?"
            ]
        }
        
        # Choisir une réponse aléatoire dans la catégorie
        import random
        if isinstance(responses[intent], list):
            response = random.choice(responses[intent])
        else:
            response = responses[intent][0] if isinstance(responses[intent], tuple) else responses[intent]
        
        # Sauvegarder la conversation
        self.conversations.append({
            'timestamp': datetime.now().isoformat(),
            'user_message': message,
            'bot_response': response,
            'intent': intent
        })
        
        return response
    
    def analyze_symptoms(self, message):
        """Analyse les symptômes mentionnés"""
        keywords = message.lower().split()
        symptom_keywords = [w for w in keywords if w not in ['je', 'ai', 'des', 'de', 'la', 'le', 'les', 'un', 'une']]
        
        possible_diseases = self.search_by_symptoms(symptom_keywords)
        
        if possible_diseases:
            return f"D'après les symptômes mentionnés, cela pourrait être lié à : {', '.join(possible_diseases)}. Voulez-vous en savoir plus sur l'une de ces maladies ?"
        else:
            return "Pouvez-vous me décrire plus précisément vos symptômes ? Par exemple : rougeur, démangeaisons, boutons, plaque..."
    
    def search_disease(self, message):
        """Cherche une maladie spécifique dans le message"""
        for disease in self.diseases:
            if disease.lower() in message.lower():
                info = self.diseases[disease]
                return f"📋 **{disease}**\n\n📝 Description : {info['description']}\n⚠️ Sévérité : {info['severity']}\n💊 Traitement suggéré : {info['treatment']}"
        return "Quelle maladie souhaitez-vous connaître ? Je peux vous renseigner sur l'eczéma, le psoriasis, l'acné, le mélanome, et bien d'autres."
    
    def suggest_treatment(self, message):
        """Suggère un traitement"""
        return "Pour un traitement adapté, il est important de :\n1️⃣ D'abord identifier la maladie exacte\n2️⃣ Consulter un dermatologue pour un diagnostic précis\n3️⃣ Ne pas appliquer de crème au hasard\n\nVoulez-vous que j'analyse vos symptômes pour vous orienter ?"

# Instance globale
chatbot = ChatbotMedical()