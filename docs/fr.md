# Spotty Energie

Prix spot de l'électricité en Autriche (EPEX Spot) : appareil Gladys, déclencheurs de scène et widget.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Spotty Energie** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration**. Les prix viennent des données de marché publiques aWATTar Autriche, sans compte ni clé. Spotty Energie ne publie pas d'API : saisissez votre **supplément** (ct/kWh, HT) et la **TVA** (20 % en Autriche) pour obtenir votre tarif, ainsi que le **seuil de prix bas** (ct/kWh).

## Appareil

L'appareil **Spot price Austria** a cinq capteurs en EUR/kWh : prix actuel, prix suivant, minimum, maximum et moyenne du jour. Il se rafraîchit chaque minute.

## Scènes et tableaux de bord

**Déclencheurs** : _Prix bas atteint_ (prix inférieur ou égal à votre seuil) et _Prix négatif atteint_, avec le prix, le début du créneau et le niveau comme variables.

**Action** : _Actualiser les prix_, qui renvoie le prix actuel, le prix le plus bas à venir et son créneau.

**Widget** : _Prix spot_ affiche prix actuel et suivant, une courbe, le niveau de prix, le créneau le moins cher à venir et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-spotty-energie/issues).
