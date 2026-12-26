import os

import mysql.connector

def get_connection():

    try:

        connection = mysql.connector.connect(
            host=os.environ.get("DB_HOST", "localhost"),
            user=os.environ.get("DB_USER", "root"),
            password=os.environ.get("DB_PASSWORD", ""),
            database=os.environ.get("DB_NAME", "ubs_db")
        )

        return connection

    except mysql.connector.Error as error:

        print("MySQL Connection Error:", error)

        return None