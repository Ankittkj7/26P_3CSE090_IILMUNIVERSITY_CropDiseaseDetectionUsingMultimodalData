import json
from urllib.parse import urlencode
from urllib.request import urlopen
from io import BytesIO
from pathlib import Path
from uuid import UUID, uuid4

from fastapi.responses import FileResponse

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException,
    Form,
    Depends
)
from PIL import Image
from sqlalchemy.orm import Session

from backend.app.ml.predict import predict_disease
from backend.app.ml.leaf_3d_reconstruction import (
    segment_leaf_image,
    reconstruct_leaf_glb,
)
from backend.app.ml.infection_analysis import (
    analyze_suspicious_regions,
)
from backend.app.schemas.prediction import PredictionResponse
from backend.app.db.database import get_db
from backend.app.db.models import Prediction, User
from backend.app.api.auth import get_current_user


router = APIRouter(
    prefix="/api/prediction",
    tags=["Prediction"]
)


def get_automatic_environment():
    params = urlencode({
        "latitude": 28.4744,
        "longitude": 77.5040,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m"
    })

    url = f"https://api.open-meteo.com/v1/forecast?{params}"

    with urlopen(url, timeout=10) as response:
        data = json.loads(
            response.read().decode("utf-8")
        )

    current = data["current"]

    return [
        float(current["temperature_2m"]),
        float(current["relative_humidity_2m"]),
        float(current["precipitation"]),
        float(current["wind_speed_10m"]),
        6.31,
        62.56,
        84.53
    ]


def get_disease_information(disease):
    disease_name = disease.lower().replace("_", " ").strip()

    information = {

        "apple apple scab": {
            "recommendation": (
                "Remove infected leaves and fallen plant debris. "
                "Maintain good air circulation by pruning overcrowded branches. "
                "Avoid unnecessary overhead irrigation and monitor the plant regularly."
            ),
            "treatment": (
                "Remove and dispose of infected leaves and affected plant material. "
                "Prune overcrowded branches to improve airflow. If disease pressure "
                "remains high, use an appropriate fungicide according to the product "
                "label and local agricultural guidance."
            ),
            "prevention": (
                "Maintain good orchard sanitation, remove fallen infected leaves, "
                "avoid prolonged leaf wetness, maintain proper pruning and use "
                "disease-resistant varieties where available."
            ),
            "treatment_hindi": (
                "संक्रमित पत्तियों और प्रभावित पौधों के हिस्सों को हटा दें। "
                "अधिक घनी शाखाओं की छंटाई करके हवा का प्रवाह बेहतर करें। "
                "यदि रोग बढ़ रहा हो तो स्थानीय कृषि सलाह के अनुसार उपयुक्त "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "गिरी हुई संक्रमित पत्तियों को हटाकर खेत या बगीचे की सफाई रखें। "
                "पत्तियों पर लंबे समय तक नमी न रहने दें। नियमित छंटाई करें और "
                "जहाँ उपलब्ध हो रोग-प्रतिरोधी किस्मों का उपयोग करें।"
            )
        },

        "apple black rot": {
            "recommendation": (
                "Remove infected fruits, leaves and dead branches. "
                "Prune affected wood carefully and maintain good airflow."
            ),
            "treatment": (
                "Remove infected fruits, leaves and dead branches. "
                "Prune affected branches and dispose of infected material away "
                "from healthy plants. Follow locally recommended fungicide practices "
                "when disease pressure is high."
            ),
            "prevention": (
                "Keep the orchard clean, remove dead wood and fallen fruit, "
                "maintain good airflow and regularly inspect new growth."
            ),
            "treatment_hindi": (
                "संक्रमित फल, पत्तियाँ और सूखी शाखाएँ हटा दें। "
                "प्रभावित शाखाओं की सावधानी से छंटाई करें और संक्रमित सामग्री "
                "को स्वस्थ पौधों से दूर रखें। रोग अधिक होने पर स्थानीय सलाह "
                "के अनुसार फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "बगीचे को साफ रखें, सूखी शाखाएँ और गिरे हुए फल हटाएँ। "
                "पौधों के बीच उचित हवा का प्रवाह रखें और नई वृद्धि की नियमित जांच करें।"
            )
        },

        "apple cedar apple rust": {
            "recommendation": (
                "Remove severely affected leaves and plant debris. "
                "Improve air circulation and reduce prolonged foliage wetness."
            ),
            "treatment": (
                "Remove severely affected leaves where practical and improve "
                "canopy airflow. Follow locally recommended fungicide management "
                "if symptoms continue to develop."
            ),
            "prevention": (
                "Maintain orchard sanitation, avoid prolonged leaf wetness, "
                "monitor plants regularly and use resistant varieties where available."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पत्तियों को हटा दें और पौधे के आसपास की सफाई रखें। "
                "हवा का प्रवाह बेहतर करें। रोग बढ़ने पर स्थानीय कृषि सलाह के अनुसार "
                "उपयुक्त फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "बगीचे को साफ रखें, पत्तियों पर लंबे समय तक नमी न रहने दें और "
                "पौधों की नियमित निगरानी करें। उपलब्ध होने पर रोग-प्रतिरोधी किस्में चुनें।"
            )
        },

        "corn maize cercospora leaf spot gray leaf spot": {
            "recommendation": (
                "Maintain field sanitation, improve airflow and monitor nearby "
                "plants for spreading symptoms."
            ),
            "treatment": (
                "Remove or manage infected crop residue where practical. "
                "Monitor the field closely and follow locally recommended "
                "fungicide management when disease pressure becomes high."
            ),
            "prevention": (
                "Use resistant varieties where available, rotate crops, "
                "manage crop residue and avoid conditions that keep leaves wet for long periods."
            ),
            "treatment_hindi": (
                "जहाँ संभव हो संक्रमित फसल अवशेषों को हटा दें। खेत की नियमित "
                "निगरानी करें और रोग अधिक होने पर स्थानीय सलाह के अनुसार "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "रोग-प्रतिरोधी किस्मों का उपयोग करें, फसल चक्र अपनाएँ और "
                "फसल अवशेषों का उचित प्रबंधन करें। पत्तियों को लंबे समय तक गीला न रहने दें।"
            )
        },

        "corn maize common rust": {
            "recommendation": (
                "Monitor the crop regularly for expanding rust lesions. "
                "Maintain good field management and avoid prolonged leaf wetness."
            ),
            "treatment": (
                "Monitor rust development and remove severely affected material "
                "where practical. If disease pressure becomes significant, follow "
                "local recommendations for fungicide treatment."
            ),
            "prevention": (
                "Use resistant varieties where available, maintain proper field "
                "management and monitor the crop regularly."
            ),
            "treatment_hindi": (
                "फसल में रस्ट के लक्षणों की नियमित जांच करें। अधिक संक्रमित "
                "पौधों के हिस्सों को जहाँ संभव हो हटा दें। रोग अधिक होने पर "
                "स्थानीय कृषि सलाह के अनुसार फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "जहाँ उपलब्ध हो रोग-प्रतिरोधी किस्मों का उपयोग करें। "
                "खेत का उचित प्रबंधन करें और फसल की नियमित निगरानी करें।"
            )
        },

        "corn maize northern leaf blight": {
            "recommendation": (
                "Manage infected crop residue, maintain crop spacing and "
                "consider resistant varieties."
            ),
            "treatment": (
                "Manage infected crop residue and monitor lesion development. "
                "Maintain good airflow and use locally recommended fungicide "
                "management when disease pressure is high."
            ),
            "prevention": (
                "Use resistant varieties, rotate crops, manage crop residue "
                "and maintain suitable plant spacing."
            ),
            "treatment_hindi": (
                "संक्रमित फसल अवशेषों का उचित प्रबंधन करें और रोग के फैलाव की निगरानी करें। "
                "हवा का अच्छा प्रवाह रखें तथा रोग अधिक होने पर स्थानीय सलाह के अनुसार "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "रोग-प्रतिरोधी किस्मों का उपयोग करें, फसल चक्र अपनाएँ और "
                "फसल अवशेषों का उचित प्रबंधन करें।"
            )
        },

        "grape black rot": {
            "recommendation": (
                "Remove infected leaves, berries and plant debris. "
                "Improve sunlight and airflow through proper pruning."
            ),
            "treatment": (
                "Remove infected berries and leaves and prune affected plant parts. "
                "Dispose of infected material away from the vineyard and follow "
                "locally recommended fungicide practices."
            ),
            "prevention": (
                "Maintain vineyard sanitation, improve canopy airflow, avoid "
                "prolonged leaf wetness and inspect developing fruit regularly."
            ),
            "treatment_hindi": (
                "संक्रमित अंगूर, पत्तियाँ और पौधे के प्रभावित हिस्से हटा दें। "
                "संक्रमित सामग्री को खेत से दूर रखें और स्थानीय सलाह के अनुसार "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "बगीचे की सफाई रखें, पौधों की छंटाई करके हवा का प्रवाह बढ़ाएँ और "
                "पत्तियों पर लंबे समय तक नमी न रहने दें।"
            )
        },

        "grape esca": {
            "recommendation": (
                "Remove severely affected plant parts and avoid spreading "
                "infected material during pruning."
            ),
            "treatment": (
                "Remove severely affected plant material where appropriate. "
                "Keep pruning tools clean and avoid transferring infected material "
                "between vines."
            ),
            "prevention": (
                "Maintain vineyard sanitation, disinfect pruning tools and "
                "inspect vines regularly for symptoms."
            ),
            "treatment_hindi": (
                "बहुत अधिक प्रभावित पौधे के हिस्सों को हटा दें। "
                "छंटाई के उपकरणों को साफ रखें और संक्रमित सामग्री को अन्य पौधों तक न पहुँचाएँ।"
            ),
            "prevention_hindi": (
                "बगीचे की स्वच्छता बनाए रखें, छंटाई के उपकरणों को कीटाणुरहित करें "
                "और बेलों की नियमित जांच करें।"
            )
        },

        "grape leaf blight": {
            "recommendation": (
                "Remove severely infected leaves and improve airflow through "
                "proper canopy management."
            ),
            "treatment": (
                "Remove severely infected leaves and plant debris. "
                "Improve canopy airflow and follow locally recommended fungicide "
                "management if symptoms continue to spread."
            ),
            "prevention": (
                "Maintain good canopy management, avoid prolonged leaf wetness "
                "and inspect vines regularly."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पत्तियों और पौधों के अवशेषों को हटा दें। "
                "हवा का प्रवाह बेहतर करें और रोग फैलने पर स्थानीय सलाह के अनुसार "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "पौधों की उचित छंटाई करें, पत्तियों पर लंबे समय तक नमी न रहने दें "
                "और बेलों की नियमित निगरानी करें।"
            )
        },

        "potato early blight": {
            "recommendation": (
                "Remove infected leaves and crop debris. Maintain adequate spacing "
                "and balanced plant nutrition."
            ),
            "treatment": (
                "Remove severely infected leaves and crop debris. "
                "Maintain plant spacing and monitor disease development. "
                "Use locally recommended fungicide management when necessary."
            ),
            "prevention": (
                "Use healthy planting material, rotate crops, manage crop residue "
                "and maintain balanced nutrition and proper irrigation."
            ),
            "treatment_hindi": (
                "संक्रमित पत्तियों और फसल अवशेषों को हटा दें। "
                "पौधों के बीच उचित दूरी रखें और रोग बढ़ने पर स्थानीय सलाह के अनुसार "
                "उपयुक्त फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "स्वस्थ बीज या रोपण सामग्री का उपयोग करें, फसल चक्र अपनाएँ और "
                "फसल अवशेषों का प्रबंधन करें। सिंचाई और पोषण संतुलित रखें।"
            )
        },

        "potato late blight": {
            "recommendation": (
                "Inspect surrounding plants because late blight can spread rapidly. "
                "Remove severely infected material and reduce prolonged leaf wetness."
            ),
            "treatment": (
                "Remove severely infected plant material where practical. "
                "Avoid working with wet foliage and use a locally recommended "
                "fungicide program according to the product label."
            ),
            "prevention": (
                "Monitor crops frequently, maintain airflow, avoid prolonged "
                "leaf wetness and use healthy planting material."
            ),
            "treatment_hindi": (
                "लेट ब्लाइट तेजी से फैल सकता है इसलिए आसपास के पौधों की जांच करें। "
                "अधिक संक्रमित हिस्सों को हटा दें और गीली पत्तियों के साथ काम करने से बचें। "
                "स्थानीय सलाह के अनुसार फफूंदनाशक का उपयोग करें।"
            ),
            "prevention_hindi": (
                "फसल की नियमित निगरानी करें, हवा का अच्छा प्रवाह रखें और "
                "पत्तियों पर लंबे समय तक नमी न रहने दें। स्वस्थ रोपण सामग्री का उपयोग करें।"
            )
        },

        "tomato bacterial spot": {
            "recommendation": (
                "Remove severely affected leaves and plant debris. "
                "Avoid overhead watering and maintain good plant spacing."
            ),
            "treatment": (
                "Remove severely affected leaves and infected debris where practical. "
                "Avoid handling plants when foliage is wet and follow locally "
                "recommended bacterial disease-management practices."
            ),
            "prevention": (
                "Use healthy planting material, avoid overhead irrigation, "
                "maintain sanitation and avoid unnecessary plant contact when wet."
            ),
            "treatment_hindi": (
                "अधिक प्रभावित पत्तियों और संक्रमित अवशेषों को हटा दें। "
                "गीले पौधों को छूने से बचें और स्थानीय कृषि सलाह के अनुसार "
                "बैक्टीरियल रोग प्रबंधन करें।"
            ),
            "prevention_hindi": (
                "स्वस्थ पौध सामग्री का उपयोग करें, ऊपर से पानी देने से बचें, "
                "खेत की सफाई रखें और गीले पौधों को अनावश्यक रूप से न छुएँ।"
            )
        },

        "tomato early blight": {
            "recommendation": (
                "Remove affected lower leaves and infected plant debris. "
                "Improve airflow and avoid overhead irrigation."
            ),
            "treatment": (
                "Remove infected lower leaves and plant debris. "
                "Improve airflow and follow locally recommended fungicide "
                "management if symptoms continue to spread."
            ),
            "prevention": (
                "Maintain proper plant spacing, avoid prolonged leaf wetness, "
                "use healthy planting material and rotate crops where practical."
            ),
            "treatment_hindi": (
                "संक्रमित निचली पत्तियों और पौधों के अवशेषों को हटा दें। "
                "हवा का प्रवाह बेहतर करें और रोग बढ़ने पर स्थानीय सलाह के अनुसार "
                "फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "पौधों के बीच उचित दूरी रखें, पत्तियों को लंबे समय तक गीला न रहने दें, "
                "स्वस्थ रोपण सामग्री का उपयोग करें और जहाँ संभव हो फसल चक्र अपनाएँ।"
            )
        },

        "tomato late blight": {
            "recommendation": (
                "Inspect nearby plants because late blight can spread quickly. "
                "Remove severely infected plant material and improve airflow."
            ),
            "treatment": (
                "Remove severely infected plant material and avoid prolonged leaf "
                "wetness. Follow locally recommended fungicide management according "
                "to the product label."
            ),
            "prevention": (
                "Monitor nearby plants frequently, maintain airflow, avoid prolonged "
                "leaf wetness and use healthy planting material."
            ),
            "treatment_hindi": (
                "लेट ब्लाइट तेजी से फैल सकता है। अधिक संक्रमित पौधों के हिस्सों को "
                "हटा दें और पत्तियों पर लंबे समय तक नमी न रहने दें। स्थानीय सलाह के "
                "अनुसार फफूंदनाशक का प्रयोग करें।"
            ),
            "prevention_hindi": (
                "आसपास के पौधों की नियमित निगरानी करें, हवा का अच्छा प्रवाह रखें "
                "और स्वस्थ रोपण सामग्री का उपयोग करें।"
            )
        },

        "tomato leaf mold": {
            "recommendation": (
                "Improve ventilation and air circulation. Avoid excessive humidity "
                "and prolonged leaf wetness."
            ),
            "treatment": (
                "Remove severely affected leaves and improve ventilation. "
                "Reduce excessive humidity and maintain good sanitation."
            ),
            "prevention": (
                "Maintain good ventilation, avoid excessive humidity, provide "
                "adequate plant spacing and avoid prolonged leaf wetness."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पत्तियों को हटा दें और पौधों के आसपास हवा का प्रवाह बढ़ाएँ। "
                "अत्यधिक नमी कम करें और सफाई बनाए रखें।"
            ),
            "prevention_hindi": (
                "अच्छा वेंटिलेशन रखें, अत्यधिक नमी से बचें, पौधों के बीच उचित दूरी रखें "
                "और पत्तियों पर लंबे समय तक नमी न रहने दें।"
            )
        },

        "tomato septoria leaf spot": {
            "recommendation": (
                "Remove infected lower leaves and plant debris. "
                "Improve airflow and avoid overhead watering."
            ),
            "treatment": (
                "Remove infected lower leaves and plant debris. "
                "Improve airflow and use locally recommended disease-control "
                "measures when symptoms continue."
            ),
            "prevention": (
                "Maintain sanitation, avoid overhead irrigation, provide adequate "
                "plant spacing and monitor lower leaves regularly."
            ),
            "treatment_hindi": (
                "संक्रमित निचली पत्तियों और पौधों के अवशेषों को हटा दें। "
                "हवा का प्रवाह बेहतर करें और रोग बढ़ने पर स्थानीय सलाह के अनुसार "
                "रोग नियंत्रण उपाय अपनाएँ।"
            ),
            "prevention_hindi": (
                "खेत की सफाई रखें, ऊपर से पानी देने से बचें, पौधों के बीच उचित दूरी "
                "रखें और निचली पत्तियों की नियमित जांच करें।"
            )
        },

        "tomato spider mites two spotted spider mite": {
            "recommendation": (
                "Inspect the undersides of leaves for mites and webbing. "
                "Reduce plant stress through appropriate watering."
            ),
            "treatment": (
                "Inspect leaf undersides for mites and webbing. "
                "Remove heavily affected leaves where practical and use an "
                "appropriate control method according to local agricultural guidance."
            ),
            "prevention": (
                "Monitor plants regularly, avoid excessive plant stress, maintain "
                "appropriate watering and encourage beneficial insects where suitable."
            ),
            "treatment_hindi": (
                "पत्तियों की निचली सतह पर माइट्स और जाले की जांच करें। "
                "अधिक संक्रमित पत्तियों को हटा दें और स्थानीय कृषि सलाह के अनुसार "
                "उचित नियंत्रण उपाय अपनाएँ।"
            ),
            "prevention_hindi": (
                "पौधों की नियमित जांच करें, पौधों को पानी की कमी से तनाव में न आने दें "
                "और जहाँ उचित हो लाभकारी कीटों को संरक्षण दें।"
            )
        },

        "tomato target spot": {
            "recommendation": (
                "Remove severely affected leaves and plant debris. "
                "Improve airflow and avoid prolonged leaf wetness."
            ),
            "treatment": (
                "Remove severely affected leaves and infected debris. "
                "Improve airflow and follow locally recommended disease-management "
                "practices if infection increases."
            ),
            "prevention": (
                "Maintain good sanitation, adequate plant spacing and airflow, "
                "and avoid prolonged leaf wetness."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पत्तियों और पौधों के अवशेषों को हटा दें। "
                "हवा का प्रवाह बेहतर करें और रोग बढ़ने पर स्थानीय कृषि सलाह के "
                "अनुसार नियंत्रण उपाय अपनाएँ।"
            ),
            "prevention_hindi": (
                "खेत की सफाई रखें, पौधों के बीच उचित दूरी रखें और पत्तियों पर "
                "लंबे समय तक नमी न रहने दें।"
            )
        },

        "tomato mosaic virus": {
            "recommendation": (
                "Remove severely affected plants where appropriate. "
                "Disinfect hands and tools and control potential weed hosts."
            ),
            "treatment": (
                "Remove severely infected plants where appropriate to reduce "
                "disease sources. Disinfect hands and tools after handling infected "
                "plants and avoid spreading plant material."
            ),
            "prevention": (
                "Use healthy planting material, disinfect tools, control weeds "
                "that may host the virus and monitor nearby plants."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पौधों को उचित तरीके से हटा दें ताकि रोग के स्रोत कम हों। "
                "संक्रमित पौधों को छूने के बाद हाथ और उपकरण साफ करें और संक्रमित "
                "पौध सामग्री को फैलने से रोकें।"
            ),
            "prevention_hindi": (
                "स्वस्थ रोपण सामग्री का उपयोग करें, उपकरणों को साफ रखें, "
                "वायरस के संभावित खरपतवार होस्ट को नियंत्रित करें और आसपास के पौधों की निगरानी करें।"
            )
        },

        "tomato yellow leaf curl virus": {
            "recommendation": (
                "Monitor and manage whitefly populations because they can transmit "
                "the virus. Control nearby weed hosts and use healthy planting material."
            ),
            "treatment": (
                "Remove severely infected plants where appropriate and manage "
                "whitefly populations. Control nearby weed hosts and follow local "
                "agricultural recommendations for vector management."
            ),
            "prevention": (
                "Use healthy planting material, monitor whiteflies regularly, "
                "control weeds and maintain field sanitation."
            ),
            "treatment_hindi": (
                "अधिक संक्रमित पौधों को उचित तरीके से हटा दें और सफेद मक्खी की "
                "संख्या को नियंत्रित करें। आसपास के खरपतवारों को नियंत्रित करें "
                "और स्थानीय कृषि सलाह का पालन करें।"
            ),
            "prevention_hindi": (
                "स्वस्थ रोपण सामग्री का उपयोग करें, सफेद मक्खी की नियमित निगरानी करें, "
                "खरपतवार नियंत्रित करें और खेत की सफाई बनाए रखें।"
            )
        }
    }

    if "healthy" in disease_name:
        return {
            "recommendation": (
                "The plant appears healthy. Continue regular monitoring, "
                "maintain proper watering and nutrition, and keep the growing "
                "area clean to prevent disease development."
            ),
            "treatment": (
                "No disease treatment is currently required. Continue normal "
                "plant care and monitor the crop for any new symptoms."
            ),
            "prevention": (
                "Maintain balanced watering and nutrition, keep the field clean, "
                "provide adequate airflow and inspect plants regularly."
            ),
            "treatment_hindi": (
                "वर्तमान में किसी रोग उपचार की आवश्यकता नहीं है। "
                "पौधे की सामान्य देखभाल जारी रखें और नए लक्षणों की निगरानी करें।"
            ),
            "prevention_hindi": (
                "संतुलित सिंचाई और पोषण रखें, खेत को साफ रखें, पर्याप्त हवा का "
                "प्रवाह बनाए रखें और पौधों की नियमित जांच करें।"
            )
        }

    return information.get(
        disease_name,
        {
            "recommendation": (
                f"{disease.replace('_', ' ')} has been detected. "
                "Inspect the affected plant carefully and maintain good field "
                "sanitation, airflow and suitable watering practices."
            ),
            "treatment": (
                f"{disease.replace('_', ' ')} has been detected. "
                "Remove severely affected plant material where appropriate, "
                "isolate affected plants when possible and consult local "
                "agricultural guidance for disease-specific treatment."
            ),
            "prevention": (
                "Maintain field sanitation, proper plant spacing, suitable "
                "watering, balanced nutrition and regular crop monitoring. "
                "Use healthy planting material and resistant varieties where available."
            ),
            "treatment_hindi": (
                f"{disease.replace('_', ' ')} का पता चला है। "
                "अधिक प्रभावित पौधों के हिस्सों को उचित तरीके से हटाएँ और "
                "संभव हो तो प्रभावित पौधे को अलग रखें। रोग के विशेष उपचार के "
                "लिए स्थानीय कृषि विशेषज्ञ की सलाह लें।"
            ),
            "prevention_hindi": (
                "खेत की सफाई रखें, पौधों के बीच उचित दूरी रखें, संतुलित सिंचाई "
                "और पोषण दें तथा फसल की नियमित निगरानी करें। जहाँ उपलब्ध हो "
                "स्वस्थ और रोग-प्रतिरोधी रोपण सामग्री का उपयोग करें।"
            )
        }
    )



# Crop names represented by the existing PlantVillage model.
CROP_NAME_MAP = {
    "Apple": "Apple",
    "Blueberry": "Blueberry",
    "Cherry_(including_sour)": "Cherry",
    "Corn_(maize)": "Corn",
    "Grape": "Grape",
    "Orange": "Orange",
    "Peach": "Peach",
    "Pepper,_bell": "Bell Pepper",
    "Potato": "Potato",
    "Raspberry": "Raspberry",
    "Soybean": "Soybean",
    "Squash": "Squash",
    "Strawberry": "Strawberry",
    "Tomato": "Tomato",
}

SUPPORTED_CROPS = set(CROP_NAME_MAP.values())


def get_crop_from_disease(disease: str) -> str | None:
    crop_prefix = str(disease).split("___", 1)[0]
    return CROP_NAME_MAP.get(crop_prefix)


@router.post(
    "/predict",
    response_model=PredictionResponse
)
async def predict(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    environment_mode: str = Form("automatic"),
    crop_type: str | None = Form(None),
    symptoms: str | None = Form(None),
    temperature: float | None = Form(None),
    humidity: float | None = Form(None),
    rainfall: float | None = Form(None),
    wind_speed: float | None = Form(None),
    soil_ph: float | None = Form(None),
    soil_moisture: float | None = Form(None),
    nitrogen: float | None = Form(None)
):

    if (
        not file.content_type
        or not file.content_type.startswith("image/")
    ):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid image file."
        )

    crop_type = crop_type.strip() if crop_type else None
    symptoms = symptoms.strip() if symptoms else None
    symptoms = symptoms or None

    if crop_type and crop_type not in SUPPORTED_CROPS:
        raise HTTPException(
            status_code=400,
            detail="Please select a supported crop type."
        )

    if symptoms and len(symptoms) > 1000:
        raise HTTPException(
            status_code=400,
            detail="Symptoms description must be 1000 characters or fewer."
        )

    if environment_mode not in ["automatic", "manual"]:
        raise HTTPException(
            status_code=400,
            detail="environment_mode must be either 'automatic' or 'manual'."
        )

    contents = await file.read()

    try:
        image = Image.open(
            BytesIO(contents)
        ).convert("RGB")
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image."
        )

    if environment_mode == "manual":

        values = [
            temperature,
            humidity,
            rainfall,
            wind_speed,
            soil_ph,
            soil_moisture,
            nitrogen
        ]

        if any(value is None for value in values):
            raise HTTPException(
                status_code=400,
                detail=(
                    "All environmental values are required "
                    "when environment_mode is 'manual'."
                )
            )

        environment = values

    else:

        try:
            environment = get_automatic_environment()

        except Exception as error:
            raise HTTPException(
                status_code=503,
                detail=f"Automatic weather data unavailable: {str(error)}"
            )

    try:
        result = predict_disease(
            image,
            environment
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )

    # ---------------------------------------------------------
    # ACTUAL UPLOADED LEAF: SEGMENTATION + 3D + REGION ANALYSIS
    # ---------------------------------------------------------

    segmented_leaf = None
    leaf_model_url = None
    leaf_model_status = "unavailable"
    leaf_model_dimensions = None

    infection_analysis = {
        "status": "unavailable",
        "regions": [],
        "disclaimer": (
            "Candidate region analysis is unavailable. "
            "No confirmed infection boundaries are provided."
        ),
    }

    # Segment the uploaded leaf only once.
    try:
        segmented_leaf = segment_leaf_image(image)

        print(
            f"Leaf segmentation successful for user {current_user.id}"
        )

    except Exception as segmentation_error:
        print(
            f"Leaf segmentation failed: {segmentation_error}"
        )

    if segmented_leaf is not None:

        # Healthy predictions should not display infection attention markers.
        predicted_disease = str(
            result.get("disease", "")
        ).strip().lower()

        if "healthy" in predicted_disease:
            infection_analysis = {
                "status": "healthy_no_regions",
                "regions": [],
                "region_count": 0,
                "estimated_attention_area_percent": 0.0,
                "disclaimer": (
                    "The model classified this leaf as healthy. "
                    "No infection attention markers are displayed."
                ),
            }

            print("Healthy prediction: infection markers skipped.")

        else:
            # Analyze Grad-CAM attention only for disease predictions.
            try:
                heatmap = result.get("gradcam_heatmap")

                if heatmap is not None:
                    infection_analysis = analyze_suspicious_regions(
                        heatmap=heatmap,
                        leaf_mask=segmented_leaf.getchannel("A"),
                    )
                else:
                    infection_analysis = {
                        "status": "gradcam_unavailable",
                        "regions": [],
                        "disclaimer": (
                            "Grad-CAM could not be generated for this "
                            "prediction. Candidate regions are unavailable."
                        ),
                    }

            except Exception as analysis_error:
                print(
                    f"Candidate region analysis failed: {analysis_error}"
                )

                infection_analysis = {
                    "status": "unavailable",
                    "regions": [],
                    "disclaimer": (
                        "Candidate region analysis could not be completed."
                    ),
                }

        # Generate the 3D model using the SAME segmented leaf.
        try:
            model_id = uuid4()

            model_directory = (
                Path(
                    r"D:\AgroFusionAI_Data\outputs\prediction_leaf_models"
                )
                / str(current_user.id)
            )

            model_directory.mkdir(
                parents=True,
                exist_ok=True,
            )

            model_path = model_directory / f"{model_id}.glb"

            reconstruction_result = reconstruct_leaf_glb(
                image=image,
                output_path=model_path,
                segmented_image=segmented_leaf,
            )

            # Translate attention coordinates from the full image
            # into the cropped leaf coordinates used by the GLB.
            alpha = segmented_leaf.getchannel("A")
            leaf_bbox = alpha.getbbox()

            if leaf_bbox is not None:
                left, top, right, bottom = leaf_bbox

                crop_width = max(right - left, 1)
                crop_height = max(bottom - top, 1)

                for region in infection_analysis.get("regions", []):
                    center = region.get("center")

                    if center:
                        region["uv"] = {
                            "u": round(
                                max(0.0, min(
                                    1.0,
                                    (center["x"] - left)
                                    / max(crop_width - 1, 1)
                                )),
                                5,
                            ),
                            "v": round(
                                max(0.0, min(
                                    1.0,
                                    1.0 - (
                                        (center["y"] - top)
                                        / max(crop_height - 1, 1)
                                    )
                                )),
                                5,
                            ),
                        }

            if model_path.exists() and model_path.stat().st_size > 0:

                leaf_model_url = (
                    f"/api/prediction/leaf-model/{model_id}"
                )

                leaf_model_status = "generated"
                leaf_model_dimensions = {
                    "width": int(reconstruction_result["width"]),
                    "height": int(reconstruction_result["height"]),
                }

                print(
                    "3D leaf model generated successfully: "
                    f"{reconstruction_result}"
                )

            else:
                print(
                    "3D reconstruction returned without a usable GLB."
                )

        except Exception as reconstruction_error:
            print(
                f"3D leaf reconstruction failed: "
                f"{reconstruction_error}"
            )

    disease = result["disease"]

    information = get_disease_information(disease)

    if "healthy" in disease.lower():
        severity = "Healthy"
    else:
        severity = "Detected"

    recommendation = information["recommendation"]
    treatment = information["treatment"]
    prevention = information["prevention"]
    treatment_hindi = information["treatment_hindi"]
    prevention_hindi = information["prevention_hindi"]

    predicted_crop = get_crop_from_disease(disease)
    crop_match = (
        crop_type == predicted_crop
        if crop_type and predicted_crop
        else None
    )

    prediction_record = Prediction(
        user_id=current_user.id,
        disease=disease,
        crop_type=crop_type,
        symptoms=symptoms,
        confidence=float(result["confidence"]),
        severity=severity,
        recommendation=recommendation,
        image_name=file.filename,
        gradcam_url=result.get("gradcam_url"),
        environment_mode=environment_mode,
        temperature=float(environment[0]),
        humidity=float(environment[1]),
        rainfall=float(environment[2]),
        wind_speed=float(environment[3]),
        soil_ph=float(environment[4]),
        soil_moisture=float(environment[5]),
        nitrogen=float(environment[6])
    )

    db.add(prediction_record)
    db.commit()
    db.refresh(prediction_record)

    return PredictionResponse(
        disease=disease,
        crop_type=crop_type,
        predicted_crop=predicted_crop,
        crop_match=crop_match,
        symptoms=symptoms,
        confidence=result["confidence"],
        severity=severity,
        recommendation=recommendation,
        treatment=treatment,
        prevention=prevention,
        treatment_hindi=treatment_hindi,
        prevention_hindi=prevention_hindi,
        gradcam_url=result.get("gradcam_url"),
        leaf_model_url=leaf_model_url,
        leaf_model_status=leaf_model_status,
        leaf_model_dimensions=leaf_model_dimensions,
        infection_analysis=infection_analysis,
        environment={
            "temperature": environment[0],
            "humidity": environment[1],
            "rainfall": environment[2],
            "wind_speed": environment[3],
            "soil_ph": environment[4],
            "soil_moisture": environment[5],
            "nitrogen": environment[6]
        }
    )

@router.get("/leaf-model/{model_id}")
def get_leaf_model(
    model_id: UUID,
    current_user: User = Depends(get_current_user),
):
    """
    Return a generated GLB only to the user who owns its folder.
    """

    model_path = (
        Path(
            r"D:\AgroFusionAI_Data\outputs\prediction_leaf_models"
        )
        / str(current_user.id)
        / f"{model_id}.glb"
    )

    if not model_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="3D leaf model not found.",
        )

    return FileResponse(
        path=str(model_path),
        media_type="model/gltf-binary",
        filename=f"agrofusionai_leaf_{model_id}.glb",
    )



